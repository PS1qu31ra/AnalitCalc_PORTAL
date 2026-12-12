import { createCipheriv, createHash, randomBytes } from "node:crypto";

const PORTAL_ORIGIN = "https://analitcalcportal.vercel.app";
const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

function encryptTicket(payload: object, secret: string): string {
  const key = createHash("sha256").update(secret, "utf8").digest();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(payload), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64url");
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== "POST") return Response.json({ error: "Método não permitido" }, { status: 405, headers: { ...NO_STORE, Allow: "POST" } });
    if (request.headers.get("origin") !== PORTAL_ORIGIN) return Response.json({ error: "Origem não autorizada" }, { status: 403, headers: NO_STORE });

    const secret = process.env.ANALITCALC_SSO_SECRET;
    if (!secret || secret.length < 32) return Response.json({ error: "Integração SSO não configurada no servidor" }, { status: 503, headers: NO_STORE });

    let payload: { token?: unknown; refreshToken?: unknown; next?: unknown };
    try {
      const raw = await request.text();
      if (raw.length > 16000) return Response.json({ error: "Solicitação muito grande" }, { status: 413, headers: NO_STORE });
      payload = JSON.parse(raw);
    } catch {
      return Response.json({ error: "JSON inválido" }, { status: 400, headers: NO_STORE });
    }

    if (typeof payload.token !== "string" || typeof payload.refreshToken !== "string" ||
        payload.token.length > 8192 || payload.refreshToken.length > 4096) {
      return Response.json({ error: "Credenciais inválidas" }, { status: 400, headers: NO_STORE });
    }

    const next = typeof payload.next === "string" && payload.next.startsWith("/") &&
      !payload.next.startsWith("//") && !payload.next.includes("\\\\") ? payload.next : "/";
    const ticket = encryptTicket({
      token: payload.token,
      refreshToken: payload.refreshToken,
      next,
      exp: Date.now() + 90_000,
    }, secret);

    return Response.json({ ticket }, { headers: NO_STORE });
  },
};
