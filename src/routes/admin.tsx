import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { BlockedPeople } from "@/components/cobra/blocks";
import { AccessGate } from "@/components/cobra/access";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/cobra";
export const Route = createFileRoute("/admin")({
  head: () => pageHead("Autorizar pessoas — Cobra Fácil", "Gerencie quem pode usar o Cobra Fácil."),
  component: Admin,
});
function Admin() {
  return (
    <AccessGate adminOnly>{(user) => <Authorization ownerEmail={user.email || ""} />}</AccessGate>
  );
}
function Authorization({ ownerEmail }: { ownerEmail: string }) {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [confirm, setConfirm] = useState<string | null>(null);
  const qc = useQueryClient();
  const list = useQuery({
    queryKey: ["authorized-emails"],
    queryFn: async () => {
      const all: { email: string; created_at: string }[] = [];
      let offset = 0;
      for (;;) {
        const r = await supabase
          .from("authorized_emails")
          .select("*")
          .order("email")
          .range(offset, offset + 499);
        if (r.error) throw new Error("Não foi possível carregar as autorizações.");
        if (!r.data.length) break;
        all.push(...r.data);
        offset += r.data.length;
      }
      return all;
    },
  });
  const action = useMutation({
    mutationFn: async (data: { email: string; remove: boolean }) => {
      const valid = z
        .string()
        .trim()
        .email("Informe um e-mail válido.")
        .max(254)
        .parse(data.email)
        .toLowerCase();
      const r = data.remove
        ? await supabase
            .from("authorized_emails")
            .delete()
            .eq("email", valid)
            .select("email")
            .single()
        : await supabase
            .from("authorized_emails")
            .insert({ email: valid })
            .select("email")
            .single();
      if (r.error)
        throw new Error(
          data.remove
            ? "Não foi possível remover."
            : "Não foi possível autorizar. O e-mail pode já estar na lista.",
        );
      return data.remove;
    },
    onSuccess: async (remove) => {
      setMessage(
        remove
          ? "Autorização manual removida. Uma assinatura paga ainda pode liberar acesso; use Bloquear pessoas para impedir o uso."
          : "E-mail autorizado. Envie o link do app para essa pessoa criar sua conta.",
      );
      if (!remove) setEmail("");
      setConfirm(null);
      await qc.invalidateQueries({ queryKey: ["authorized-emails"] });
    },
    onError: (err) =>
      setMessage(err instanceof Error ? err.message : "Não foi possível alterar o acesso."),
  });
  return (
    <main className="wrap">
      <header>
        <h1>Autorizar pessoas</h1>
        <p className="sub">Você decide quem pode usar o Cobra Fácil.</p>
      </header>
      <Link to="/app">← Voltar às minhas cobranças</Link>
      <section className="card">
        <h2>Dar acesso por e-mail</h2>
        <p className="sub">
          A pessoa deve criar uma conta e confirmar exatamente o e-mail autorizado. Você não tem
          acesso às cobranças ou ao perfil dela.
        </p>
        <form
          className="profile-form"
          onSubmit={(e) => {
            e.preventDefault();
            action.mutate({ email, remove: false });
          }}
        >
          <div className="f">
            <label htmlFor="authorize-email">E-mail da pessoa</label>
            <input
              id="authorize-email"
              type="email"
              required
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="pessoa@exemplo.com"
            />
          </div>
          <button className="btn primary" disabled={action.isPending}>
            {action.isPending ? "Aguarde…" : "Autorizar acesso"}
          </button>
        </form>
        <p
          role={action.isError ? "alert" : "status"}
          className={action.isError ? "error" : "status"}
        >
          {message}
        </p>
      </section>
      <BlockedPeople />
      <section className="card">
        <h2>Pessoas autorizadas</h2>
        <p className="sub">Dono: {ownerEmail}. Seu próprio acesso não pode ser removido aqui.</p>
        {list.isPending ? (
          <p role="status">Carregando autorizações…</p>
        ) : list.error ? (
          <>
            <p role="alert" className="error">
              {list.error.message}
            </p>
            <button className="btn" onClick={() => void list.refetch()}>
              Tentar novamente
            </button>
          </>
        ) : (
          <ul className="admin-list">
            {!list.data.length && <li>Nenhuma pessoa autorizada ainda.</li>}
            {list.data.map((row) => (
              <li key={row.email}>
                <span>{row.email}</span>
                <div className="acts">
                  <button
                    className="btn small danger"
                    disabled={action.isPending}
                    onClick={() =>
                      confirm === row.email
                        ? action.mutate({ email: row.email, remove: true })
                        : setConfirm(row.email)
                    }
                  >
                    {confirm === row.email ? "Confirmar remoção" : "Remover acesso"}
                  </button>
                  {confirm === row.email && (
                    <button className="btn small" onClick={() => setConfirm(null)}>
                      Cancelar
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
