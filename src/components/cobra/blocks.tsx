import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
export function BlockedPeople() {
  const [email, setEmail] = useState("");
  const qc = useQueryClient();
  const list = useQuery({
    queryKey: ["blocked-emails"],
    queryFn: async () => {
      const result = await supabase.from("blocked_emails").select("email").order("email");
      if (result.error) throw new Error("Não foi possível consultar os bloqueios.");
      return result.data;
    },
  });
  const action = useMutation({
    mutationFn: async (input: { email: string; unblock: boolean }) => {
      const email = z.string().trim().email().max(254).parse(input.email).toLowerCase();
      const result = input.unblock
        ? await supabase.from("blocked_emails").delete().eq("email", email)
        : await supabase.from("blocked_emails").insert({ email });
      if (result.error) throw new Error("Não foi possível alterar o bloqueio.");
    },
    onSuccess: async () => {
      setEmail("");
      await qc.invalidateQueries({ queryKey: ["blocked-emails"] });
    },
  });
  return (
    <section className="card">
      <h2>Bloquear pessoas</h2>
      <p>
        O bloqueio impede o uso mesmo com assinatura paga ou autorização manual. Não cancela a
        assinatura nem interrompe a cobrança: a pessoa deve cancelar em “Gerenciar assinatura”.
        Desbloquear restaura o acesso somente se houver pagamento vigente ou autorização manual.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (window.confirm("Bloquear este e-mail mesmo se a pessoa tiver uma assinatura paga?"))
            action.mutate({ email, unblock: false });
        }}
      >
        <div className="f">
          <label htmlFor="block-email">E-mail para bloquear</label>
          <input
            id="block-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <button className="btn danger" disabled={action.isPending}>
          Bloquear acesso
        </button>
      </form>
      {list.error && <p role="alert">{list.error.message}</p>}
      {action.error && <p role="alert">{action.error.message}</p>}
      <ul className="admin-list">
        {list.data?.map((row) => (
          <li key={row.email}>
            {row.email}
            <button
              className="btn small"
              disabled={action.isPending}
              onClick={() => {
                if (window.confirm("Desbloquear este e-mail?"))
                  action.mutate({ email: row.email, unblock: true });
              }}
            >
              Desbloquear
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
