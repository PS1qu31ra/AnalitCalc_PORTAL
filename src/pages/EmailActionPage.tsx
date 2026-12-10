import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { applyActionCode, verifyPasswordResetCode, confirmPasswordReset } from "firebase/auth";
import { firebaseAuth } from "../lib/firebase";
import styles from "../components/cadastro/Cadastro.module.css";

export default function EmailActionPage() {
  const [params] = useSearchParams();
  const [pt, setPt] = useState(() => (params.get("lang") || navigator.language).toLowerCase().startsWith("pt"));
  const mode = params.get("mode");
  const code = params.get("oobCode") || "";
  const reset = mode === "resetPassword";
  const supported = !!code && (reset || mode === "verifyEmail");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<"invalid" | "password" | "retry" | null>(null);
  async function submit() {
    const auth = firebaseAuth;
    if (!auth || !supported || busy || done) return;
    if (reset && (password.length < 8 || password !== confirmation)) { setError("password"); return; }
    setBusy(true); setError(null);
    try {
      if (reset) {
        await verifyPasswordResetCode(auth, code);
        await confirmPasswordReset(auth, code, password);
      } else { await applyActionCode(auth, code); }
      setDone(true); setPassword(""); setConfirmation("");
    } catch (e) {
      const c = typeof e === "object" && e && "code" in e ? e.code : "";
      setError(c === "auth/invalid-action-code" || c === "auth/expired-action-code" ? "invalid" : "retry");
    } finally { setBusy(false); }
  }
  const title = done ? (reset ? (pt ? "Senha atualizada" : "Password updated") : (pt ? "E-mail confirmado" : "Email verified")) : reset ? (pt ? "Crie uma nova senha" : "Create a new password") : (pt ? "Confirme seu e-mail" : "Verify your email");
  return <main className={styles.page}><section className={styles.successCard}>
    <div style={{display:"flex", justifyContent:"flex-end", marginBottom:20}}><button type="button" className={styles.secondaryButton} onClick={() => setPt(!pt)}>{pt ? "PT / EN" : "EN / PT"}</button></div>
    <div className={styles.successIcon} style={done ? undefined : {background:"#991b1b"}}>{done ? "✓" : "AC"}</div>
    <span className={styles.eyebrow}>ANALITCALC</span><h1>{title}</h1>
    <p>{done ? (pt ? "Você já pode entrar no portal." : "You can now sign in to the portal.") : !supported ? (pt ? "Link inválido. Solicite um novo e-mail." : "Invalid link. Request a new email.") : reset ? (pt ? "Escolha uma senha com pelo menos 8 caracteres." : "Choose a password with at least 8 characters.") : (pt ? "Confirme seu endereço para acessar o portal." : "Verify your address to access the portal.")}</p>
    {!done && supported && <form onSubmit={e => {e.preventDefault(); void submit();}} style={{display:"grid", gap:16, marginBottom:20}}>
      {reset && <><label className={styles.fieldFull}><span>{pt ? "Nova senha" : "New password"}</span><input type="password" autoComplete="new-password" required minLength={8} value={password} onChange={e => setPassword(e.target.value)}/></label><label className={styles.fieldFull}><span>{pt ? "Confirme a senha" : "Confirm password"}</span><input type="password" autoComplete="new-password" required minLength={8} value={confirmation} onChange={e => setConfirmation(e.target.value)}/></label></>}
      {error && <p role="alert">{error === "password" ? (pt ? "As senhas devem coincidir e ter pelo menos 8 caracteres." : "Passwords must match and contain at least 8 characters.") : error === "invalid" ? (pt ? "Link expirado ou já utilizado. Solicite outro." : "Expired or used link. Request another.") : (pt ? "Não foi possível concluir. Tente novamente." : "Could not complete the action. Try again.")}</p>}
      <button className={styles.primaryButton} disabled={busy || !firebaseAuth || error === "invalid"}>{busy ? (pt ? "Aguarde..." : "Please wait...") : reset ? (pt ? "Salvar senha" : "Save password") : (pt ? "Confirmar e-mail" : "Verify email")}</button>
      {!firebaseAuth && <p role="alert">{pt ? "Autenticação indisponível." : "Authentication unavailable."}</p>}
    </form>}
    <Link to="/login" className={styles.primaryButton}>{pt ? "Ir para o login" : "Go to sign in"}</Link>
  </section></main>;
}
