import { SignJWT, importPKCS8 } from 'jose';

// Snapshot from the historical Vercel report, not a sum of daily unique users.
const historical = { countries: ['br', 'us', 'ie'], visitors: 306, views: 1475 };
const startDate = '2026-12-11';

type Report = { rows?: { dimensionValues?: { value?: string }[]; metricValues?: { value?: string }[] }[] };
async function current() {
  const raw = process.env.GOOGLE_ANALYTICS_CREDENTIALS;
  const property = process.env.GOOGLE_ANALYTICS_PROPERTY_ID;
  if (!raw || !property || !/^\d+$/.test(property)) throw new Error('Missing analytics configuration');
  const credentials = JSON.parse(raw);
  const key = await importPKCS8(credentials.private_key, 'RS256');
  const assertion = await new SignJWT({ scope: 'https://www.googleapis.com/auth/analytics.readonly' })
    .setProtectedHeader({ alg: 'RS256' }).setIssuer(credentials.client_email)
    .setAudience('https://oauth2.googleapis.com/token').setIssuedAt().setExpirationTime('5m').sign(key);
  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
    signal: AbortSignal.timeout(8000),
  });
  if (!tokenResponse.ok) throw new Error(`OAuth HTTP ${tokenResponse.status}`);
  const { access_token } = await tokenResponse.json();
  async function report(body: object): Promise<Report> {
    const response = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${property}:runReport`, {
      method: 'POST', headers: { Authorization: `Bearer ${access_token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ dateRanges: [{ startDate, endDate: 'today' }], ...body }), signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`Analytics HTTP ${response.status}`);
    return response.json();
  }
  const [totals, geography] = await Promise.all([
    report({ metrics: [{ name: 'totalUsers' }, { name: 'screenPageViews' }] }),
    report({ dimensions: [{ name: 'countryId' }], metrics: [{ name: 'totalUsers' }], limit: 300 }),
  ]);
  const values = totals.rows?.[0]?.metricValues ?? [];
  return { visitors: Number(values[0]?.value ?? 0), views: Number(values[1]?.value ?? 0), countries: (geography.rows ?? []).map(row => row.dimensionValues?.[0]?.value?.toLowerCase() ?? '').filter(code => /^[a-z]{2}$/.test(code) && code !== 'zz') };
}
export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'GET') return Response.json({ ok: false }, { status: 405, headers: { Allow: 'GET' } });
    let liveAvailable = false;
    let live = { visitors: 0, views: 0, countries: [] as string[] };
    try { live = await current(); liveAvailable = true; }
    catch (error) { console.warn('Analytics unavailable:', error instanceof Error ? error.message : 'unknown'); }
    return Response.json({ ok: true, liveAvailable,
      countries: [...new Set([...historical.countries, ...live.countries])].map(country => ({ country, value: 1 })),
      totalVisitors: historical.visitors + live.visitors,
      totalViews: historical.views + live.views,
    }, { headers: { 'Cache-Control': liveAvailable ? 'public, max-age=0, s-maxage=300' : 'no-store' } });
  },
};
