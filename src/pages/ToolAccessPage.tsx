import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { useNavigate, useLocation } from "react-router-dom";
import { firebaseAuth } from "../lib/firebase";

const tool = "https://analitcalc-web.vercel.app";

export default function ToolAccessPage() {
  const navigate = useNavigate();
  const { search } = useLocation();
  const [error, setError] = useState("");

  useEffect(() => {
    const auth = firebaseAuth;
    if (!auth) { setError("Autenticação indisponível."); return; }
    let active = true;
    const unsub = onAuthStateChanged(auth, async user => {
      if (!active) return;
      if (!user || !user.emailVerified) {
        navigate("/login?next=" + encodeURIComponent("/sso" + search), { replace: true });
        return;
      }
      try {
        const token = await user.getIdToken();
        const refreshToken = user.refreshToken;
        const next = new URLSearchParams(search).get("next") || "/";
        const response = await fetch("/api/sso/issue", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          cache: "no-store",
          body: JSON.stringify({ token, refreshToken, next }),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok || typeof data.ticket !== "string") {
          throw new Error(typeof data.error === "string" ? data.error : "Não foi possível emitir a autorização.");
        }
        if (!active) return;
        const form = document.createElement("form");
        form.method = "POST";
        form.action = tool + "/api/analitbot-conhecimento/sso";
        const field = document.createElement("input");
        field.type = "hidden";
        field.name = "ticket";
        field.value = data.ticket;
        form.appendChild(field);
        document.body.appendChild(form);
        form.submit();
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Não foi possível autorizar o acesso. Volte ao painel e tente novamente.");
      }
    });
    return () => { active = false; unsub(); };
  }, [navigate, search]);

  return <main style={{padding: 48, textAlign: "center"}}>{error || "Autorizando acesso à Titulometria…"} <a href="/painel">Voltar ao painel</a></main>;
}
