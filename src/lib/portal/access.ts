export type IdiomaFerramenta = "pt-BR" | "en";

export type TextoMultilingue = {
  "pt-BR"?: string;
  en?: string;
};

export type PlataformaDoUsuario = {
  id: string;
  slug: string;
  platform: string;
  category: string | null;
  name: string;
  nameI18n?: TextoMultilingue | null;
  description: string | null;
  descriptionI18n?: TextoMultilingue | null;
  status: "active" | "development" | "disabled";
  /** Legacy URL retained for backward compatibility with existing Firestore documents. */
  url: string | null;
  /** Independent destinations for each portal language. */
  urls?: {
    "pt-BR"?: string | null;
    en?: string | null;
  } | null;
  accessMode: "public" | "restricted";
  accessRole: string | null;
  permissionStatus: "active" | "blocked" | "pending" | null;
};

export function temAcesso(plataforma: PlataformaDoUsuario) {
  if (plataforma.status !== "active") return false;
  if (plataforma.accessMode === "public") return true;
  return plataforma.permissionStatus === "active";
}

export function textoDaFerramenta(
  original: string,
  traduzido: TextoMultilingue | null | undefined,
  idioma: IdiomaFerramenta,
): string {
  const valor = idioma === "en" ? traduzido?.en : traduzido?.["pt-BR"];
  return typeof valor === "string" && valor.trim() ? valor.trim() : original;
}

export function urlDaFerramenta(
  plataforma: PlataformaDoUsuario,
  idioma: IdiomaFerramenta,
): string | null {
  // New schema: urls.pt-BR and urls.en. Do not silently open the other language.
  const destino = idioma === "en"
    ? plataforma.urls?.en
    : plataforma.urls?.["pt-BR"];

  // Backward compatibility: old records with a single URL are treated as Portuguese.
  const escolhido = destino || (idioma === "pt-BR" ? plataforma.url : null);
  return urlSegura(escolhido ?? null);
}

export function urlSegura(valor: string | null): string | null {
  if (!valor) return null;
  try {
    const url = new URL(valor);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}
