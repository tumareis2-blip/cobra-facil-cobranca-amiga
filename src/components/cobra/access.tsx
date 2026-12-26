import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { User } from "@supabase/supabase-js";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { z } from "zod";

export function AccessGate({
  children,
  adminOnly = false,
  signedInOnly = false,
}: {
  children: (user: User, admin: boolean) => ReactNode;
  adminOnly?: boolean;
  signedInOnly?: boolean;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const qc = useQueryClient();
  useEffect(() => {
    let live = true;
    const load = async () => {
      const result = await supabase.auth.getUser();
      if (!live) return;
      if (result.error && result.error.name !== "AuthSessionMissingError")
        setError("Não foi possível verificar sua conta. Tente entrar novamente.");
      setUser(result.data.user);
      setReady(true);
    };
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      qc.clear();
      setTimeout(() => void load(), 0);
    });
    void load();
    return () => {
      live = false;
      subscription.unsubscribe();
    };
  }, [qc]);
  const access = useQuery({
    queryKey: ["access", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const verified = await supabase.auth.getUser();
      if (verified.error || !verified.data.user) throw new Error("Entre novamente para continuar.");
      const [allowed, role] = await Promise.all([
        supabase.rpc("is_authorized"),
        supabase.rpc("has_role", { _user_id: verified.data.user.id, _role: "admin" }),
      ]);
      if (allowed.error || role.error) throw new Error("Não foi possível verificar a autorização.");
      return { allowed: allowed.data, admin: role.data };
    },
    retry: false,
  });
  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    const result = await supabase.auth.signOut();
    if (result.error) setError("Não foi possível sair. Tente novamente.");
    else {
      qc.clear();
      setUser(null);
      setError("");
    }
  }
  if (!ready)
    return (
      <main className="wrap auth-wrap">
        <p role="status" className="page-status">
          Verificando sua conta…
        </p>
      </main>
    );
  if (!user) return <Login initialError={error} />;
  if (access.isPending)
    return (
      <main className="wrap auth-wrap">
        <p role="status" className="page-status">
          Verificando acesso…
        </p>
      </main>
    );
  if (access.error)
    return (
      <main className="wrap auth-wrap">
        <section className="card">
          <h1>Não foi possível verificar o acesso</h1>
          <p className="error" role="alert">
            {access.error.message}
          </p>
          <button className="btn primary" onClick={() => void access.refetch()}>
            Tentar novamente
          </button>
          <button className="btn" onClick={() => void signOut()}>
            Sair
          </button>
        </section>
      </main>
    );
  if ((!signedInOnly && !access.data.allowed) || (adminOnly && !access.data.admin))
    return (
      <main className="wrap auth-wrap">
        <section className="card">
          <h1>Acesso não autorizado</h1>
          <p className="sub">
            {adminOnly
              ? "Esta página é exclusiva do dono do Cobra Fácil."
              : "Assine o plano mensal para liberar acesso após o pagamento confirmado, ou peça uma autorização manual ao dono. Se houver um bloqueio, o dono precisa removê-lo."}
          </p>
          <p>{user.email}</p>
          {!adminOnly && (
            <Link to="/assinatura" className="btn primary">
              Assinar por R$ 29,90/mês
            </Link>
          )}
          <button className="btn primary" onClick={() => void access.refetch()}>
            Verificar autorização
          </button>
          <button className="btn" onClick={() => void signOut()}>
            Sair e usar outra conta
          </button>
          <Link to="/">Voltar à página inicial</Link>
        </section>
      </main>
    );
  return (
    <>
      <div className="wrap" style={{ paddingBottom: 0, gap: 8 }}>
        <nav className="app-nav" aria-label="Sua conta">
          <Link to="/">← Página inicial</Link>
          <div className="acts">
            <Link to="/assinatura" className="btn small">
              Minha assinatura
            </Link>
            {access.data.admin && (
              <Link to="/admin" className="btn small">
                Autorizar pessoas
              </Link>
            )}
            <button className="btn small" onClick={() => void signOut()}>
              Sair
            </button>
          </div>
        </nav>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
      </div>
      {children(user, access.data.admin)}
    </>
  );
}
function GoogleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}
function Login({ initialError }: { initialError: string }) {
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(initialError);
  const [isError, setIsError] = useState(!!initialError);
  const title =
    mode === "signup"
      ? "Crie sua conta"
      : mode === "forgot"
        ? "Recuperar senha"
        : "Entre no Cobra Fácil";
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = new FormData(e.currentTarget);
    const schema = z.object({
      email: z.string().trim().email("Informe um e-mail válido.").max(254),
      password:
        mode === "forgot"
          ? z.string()
          : z.string().min(8, "Use uma senha com pelo menos 8 caracteres."),
      name: z.string().trim().max(120),
      phone: z.string().trim().max(40),
    });
    const parsed = schema.safeParse({
      email: values.get("email"),
      password: values.get("password") || "",
      name: values.get("name") || "",
      phone: values.get("phone") || "",
    });
    if (!parsed.success) {
      setMessage(parsed.error.issues[0]?.message || "Confira os dados.");
      setIsError(true);
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const { email, password, name, phone } = parsed.data;
      if (mode === "forgot") {
        const r = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin + "/reset-password",
        });
        if (r.error) throw r.error;
        setMessage(
          "Se houver uma conta com esse e-mail, você receberá um link para criar uma nova senha.",
        );
      } else if (mode === "signup") {
        const r = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin + "/app", data: { name, phone } },
        });
        if (r.error) throw r.error;
        setMessage(
          "Confira seu e-mail e confirme sua conta. Depois, entre aqui. O pagamento confirmado ou a autorização manual do dono libera o acesso.",
        );
      } else {
        const r = await supabase.auth.signInWithPassword({ email, password });
        if (r.error) throw r.error;
      }
      setIsError(false);
    } catch {
      setMessage(
        mode === "login"
          ? "Não foi possível entrar. Confira e-mail e senha e confirme seu e-mail."
          : "Não foi possível enviar o pedido. Aguarde um momento e tente novamente.",
      );
      setIsError(true);
    } finally {
      setBusy(false);
    }
  }
  async function oauth(provider: "google" | "lovable") {
    setBusy(true);
    setMessage("");
    try {
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: window.location.origin + "/app",
      });
      if (result.error) throw result.error;
    } catch {
      setIsError(true);
      setMessage(
        "Não foi possível entrar por esse serviço. Tente novamente ou use e-mail e senha.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="wrap auth-wrap">
      <Link to="/" className="brand-name">
        Cobra Fácil
      </Link>
      <section className="card">
        <h1 style={{ fontSize: 26 }}>{title}</h1>
        <p className="sub">Suas cobranças organizadas, onde você estiver.</p>
        {mode !== "forgot" && (
          <>
            <button
              className="btn social google"
              disabled={busy}
              onClick={() => void oauth("google")}
            >
              <GoogleIcon />
              Continuar com Google
            </button>
            <button className="btn social" disabled={busy} onClick={() => void oauth("lovable")}>
              <LovableMark />
              Continuar com Lovable
            </button>
            <div className="divider">ou use seu e-mail</div>
          </>
        )}
        <form onSubmit={(e) => void submit(e)}>
          {mode === "signup" && (
            <>
              <div className="f">
                <label htmlFor="signup-name">Nome</label>
                <input id="signup-name" name="name" autoComplete="name" required maxLength={120} />
              </div>
              <div className="f">
                <label htmlFor="signup-phone">Telefone</label>
                <input
                  id="signup-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  maxLength={40}
                />
              </div>
            </>
          )}
          <div className="f">
            <label htmlFor="login-email">E-mail</label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
            />
          </div>
          {mode !== "forgot" && (
            <div className="f">
              <label htmlFor="login-password">Senha</label>
              <input
                id="login-password"
                name="password"
                type="password"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                required
                minLength={8}
              />
            </div>
          )}
          <button className="btn primary" disabled={busy}>
            {busy
              ? "Aguarde…"
              : mode === "signup"
                ? "Criar conta"
                : mode === "forgot"
                  ? "Enviar link de recuperação"
                  : "Entrar"}
          </button>
        </form>
        {message && (
          <p role={isError ? "alert" : "status"} className={isError ? "error" : "sub"}>
            {message}
          </p>
        )}
        <div className="acts">
          <button
            className="btn small"
            disabled={busy}
            onClick={() => {
              setMode(mode === "signup" || mode === "forgot" ? "login" : "signup");
              setMessage("");
            }}
          >
            {mode === "login" ? "Criar uma conta" : "Já tenho uma conta"}
          </button>
          {mode === "login" && (
            <button
              className="btn small"
              disabled={busy}
              onClick={() => {
                setMode("forgot");
                setMessage("");
              }}
            >
              Esqueci minha senha
            </button>
          )}
        </div>
        <p className="fine">
          O acesso é privado. Criar uma conta não basta: o pagamento confirmado ou uma autorização
          manual libera o uso.
        </p>
      </section>
    </main>
  );
}
