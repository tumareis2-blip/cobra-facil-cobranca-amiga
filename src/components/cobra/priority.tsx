import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { analyzePriority } from "@/lib/priority.functions";
import { hasCurrentPriority } from "@/lib/priority";
import type { Charge } from "@/lib/cobra";

export function PriorityPanel({ charge, today }: { charge: Charge; today: string }) {
  const qc = useQueryClient();
  const analyze = useServerFn(analyzePriority);
  const mutation = useMutation({
    mutationFn: (input: { data: { id: string; confirmed: true } }) => analyze(input),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["collections", charge.user_id] });
    },
  });
  const current = hasCurrentPriority(charge, today);
  return (
    <section className="msg-panel" aria-label={`Prioridade de ${charge.client}`}>
      <h3>
        {current ? `Prioridade: ${charge.priority_score}/100` : "Prioridade ainda não analisada"}
      </h3>
      {current && <p>{charge.priority_reason}</p>}
      <p className="sub">
        Sugestão de IA: quanto maior a pontuação, maior a urgência. Nenhuma ação é automática.
      </p>
      <button
        className="btn small"
        disabled={mutation.isPending}
        onClick={() => {
          if (
            window.confirm(
              "Analisar esta cobrança com IA? Apenas o valor e os dias de atraso serão enviados ao AI Gateway. Isso usa créditos de IA e não envia mensagens nem altera o pagamento.",
            )
          )
            mutation.mutate({ data: { id: charge.id, confirmed: true } });
        }}
      >
        {mutation.isPending
          ? "Analisando…"
          : current
            ? "Atualizar prioridade com IA"
            : "Analisar prioridade com IA"}
      </button>
      {mutation.isPending && <p role="status">Gerando pontuação e motivo… Aguarde a conclusão.</p>}
      {mutation.error && (
        <p className="error" role="alert">
          {mutation.error.message}
        </p>
      )}
    </section>
  );
}
