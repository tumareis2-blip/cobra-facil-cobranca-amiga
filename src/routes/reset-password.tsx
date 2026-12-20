import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/cobra";
export const Route = createFileRoute("/reset-password")({
  head: () =>
    pageHead("Criar nova senha — Cobra Fácil", "Recupere o acesso à sua conta do Cobra Fácil."),
  component: Reset,
});
function Reset() {
  const [ready, setReady] = useState(false);
  const [valid, setValid] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const recovery = new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery";
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setValid(true);
        setReady(true);
      }
    });
    void supabase.auth.getUser().then((result) => {
      setValid((prev) => prev || (recovery && !!result.data.user));
      setReady(true);
    });
    return () => subscription.unsubscribe();
  }, []);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8 || password !== confirm) {
      setMessage("Use pelo menos 8 caracteres e confirme a mesma senha.");
      return;
    }
    setBusy(true);
    try {
      const r = await supabase.auth.updateUser({ password });
      if (r.error) throw r.error;
      setDone(true);
      setMessage("Senha atualizada. Você já pode entrar no app.");
    } catch {
      setMessage("Não foi possível atualizar a senha. Solicite um novo link e tente novamente.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="wrap auth-wrap">
      <section className="card">
        <h1 style={{ fontSize: 26 }}>Criar nova senha</h1>
        {!ready ? (
          <p role="status">Verificando link…</p>
        ) : !valid ? (
          <p role="alert">
            Este link não é válido ou expirou. Volte à entrada e solicite um novo link em “Esqueci
            minha senha”.
          </p>
        ) : !done ? (
          <form className="profile-form" onSubmit={(e) => void save(e)}>
            <div className="f">
              <label htmlFor="new-password">Nova senha</label>
              <input
                id="new-password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div className="f">
              <label htmlFor="confirm-password">Confirmar nova senha</label>
              <input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </div>
            <button className="btn primary" disabled={busy}>
              {busy ? "Salvando…" : "Salvar nova senha"}
            </button>
          </form>
        ) : null}
        {message && <p role={done ? "status" : "alert"}>{message}</p>}
        <Link to="/app" className="btn">
          Voltar à entrada
        </Link>
      </section>
    </main>
  );
}
