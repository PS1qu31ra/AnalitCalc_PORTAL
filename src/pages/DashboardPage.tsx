import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { collection, doc, getDoc, getDocs } from "firebase/firestore";
import { firebaseAuth, firebaseDb } from "../lib/firebase";
import type { PlataformaDoUsuario, TextoMultilingue } from "../lib/portal/access";
import { PainelUsuario } from "../components/painel/PainelUsuario";

type DashboardData = {
  perfil: { full_name: string | null; institution: string | null; profile_type: string | null } | null;
  plataformas: PlataformaDoUsuario[];
};
type SessionUser = { id: string; name: string; email: string };

function textoMultilingue(valor: unknown): TextoMultilingue | null {
  if (!valor || typeof valor !== "object" || Array.isArray(valor)) return null;
  const objeto = valor as Record<string, unknown>;
  return {
    "pt-BR": typeof objeto["pt-BR"] === "string" ? objeto["pt-BR"] : undefined,
    en: typeof objeto.en === "string" ? objeto.en : undefined,
  };
}

function urlsMultilingues(valor: unknown): PlataformaDoUsuario["urls"] {
  if (!valor || typeof valor !== "object" || Array.isArray(valor)) return null;
  const objeto = valor as Record<string, unknown>;
  return {
    "pt-BR": typeof objeto["pt-BR"] === "string" ? objeto["pt-BR"] : null,
    en: typeof objeto.en === "string" ? objeto.en : null,
  };
}

export default function DashboardPage() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [status, setStatus] = useState<"loading" | "signedOut" | "ready">("loading");
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    if (!firebaseAuth || !firebaseDb) {
      setError("Configure as variaveis VITE_FIREBASE_* para ativar o painel.");
      setStatus("ready");
      return;
    }
    const auth = firebaseAuth;
    const db = firebaseDb;
    const unsubscribe = onAuthStateChanged(auth, async (current) => {
      if (!alive) return;
      if (!current) { setStatus("signedOut"); setUser(null); return; }
      if (!current.emailVerified) {
        await signOut(auth);
        if (alive) { setStatus("signedOut"); setUser(null); }
        return;
      }
      setStatus("ready");
      setUser({ id: current.uid, name: current.displayName || "", email: current.email || "" });
      setError("");
      try {
        const [perfil, apps, permissoes] = await Promise.all([
          getDoc(doc(db, "userProfiles", current.uid)),
          getDocs(collection(db, "apps")),
          getDocs(collection(db, "userPermissions", current.uid, "apps")),
        ]);
        const p = perfil.exists() ? perfil.data() : null;
        const acesso = new Map(permissoes.docs.map((item) => [item.id, item.data()]));
        const plataformas: PlataformaDoUsuario[] = apps.docs.map((appDoc) => {
          const app = appDoc.data();
          const permission = acesso.get(appDoc.id);
          const statusApp = app.status === "active" || app.status === "disabled" ? app.status : "development";
          const statusPermissao = permission?.status === "active" || permission?.status === "blocked" || permission?.status === "pending"
            ? permission.status as "active" | "blocked" | "pending" : null;

          const urls = urlsMultilingues(app.urls);
          // Support a transitional flat schema too, without changing existing documents.
          const urlPt = typeof app.urlPt === "string" ? app.urlPt : urls?.["pt-BR"];
          const urlEn = typeof app.urlEn === "string" ? app.urlEn : urls?.en;

          return {
            id: appDoc.id,
            slug: appDoc.id,
            platform: typeof app.platform === "string" && app.platform.trim() ? app.platform : "AnalitCalc",
            category: typeof app.category === "string" ? app.category : null,
            name: typeof app.name === "string" ? app.name : appDoc.id,
            nameI18n: textoMultilingue(app.nameI18n ?? app.names),
            description: typeof app.description === "string" ? app.description : null,
            descriptionI18n: textoMultilingue(app.descriptionI18n ?? app.descriptions),
            url: typeof app.url === "string" ? app.url : urlPt ?? (typeof app.urlPt === "string" ? app.urlPt : null),
            urls: {
              "pt-BR": urlPt ?? (typeof app.url === "string" ? app.url : null),
              en: urlEn ?? null,
            },
            status: statusApp,
            accessMode: (app.accessMode === "public" ? "public" : "restricted") as PlataformaDoUsuario["accessMode"],
            accessRole: typeof permission?.accessRole === "string" ? permission.accessRole : null,
            permissionStatus: statusPermissao,
          };
        }).filter((a) => a.status !== "disabled")
          .sort((a, b) => Number(b.status === "active") - Number(a.status === "active") || a.name.localeCompare(b.name));

        if (alive) setData({
          perfil: p ? {
            full_name: typeof p.fullName === "string" ? p.fullName : null,
            institution: typeof p.institution === "string" ? p.institution : null,
            profile_type: typeof p.profileType === "string" ? p.profileType : null,
          } : null,
          plataformas,
        });
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : "Erro ao consultar o Firestore.");
      }
    }, () => {
      if (alive) { setError("Falha ao verificar a sessao do Firebase."); setStatus("ready"); }
    });
    return () => { alive = false; unsubscribe(); };
  }, []);

  if (status === "loading") return <main style={{padding:60,textAlign:"center"}}>Carregando sua sessão...</main>;
  if (status === "signedOut") return <Navigate to="/login" replace />;
  return <PainelUsuario
    nome={data?.perfil?.full_name || user?.name || "Usuário"}
    email={user?.email || ""}
    instituicao={data?.perfil?.institution || null}
    tipoPerfil={data?.perfil?.profile_type || null}
    plataformas={data?.plataformas || []}
    erroDados={error || undefined}
  />;
}
