import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AccessGate } from "@/components/cobra/access";
import { supabase } from "@/integrations/supabase/client";
import { checkoutDetails, subscriptionPortal } from "@/lib/billing.functions";
import { getBillingEnvironment, openMonthlyCheckout } from "@/lib/billing-browser";
import { pageHead } from "@/lib/cobra";
export const Route = createFileRoute("/assinatura")({
  head: () =>
    pageHead("Assinatura — Cobra Fácil", "Assine o Cobra Fácil e gerencie sua assinatura mensal."),
  component: SubscriptionPage,
});
function SubscriptionPage() {
  return <AccessGate signedInOnly>{(user) => <Subscription userId={user.id} />}</AccessGate>;
}
function Subscription({ userId }: { userId: string }) {
  const environment = getBillingEnvironment();
  const getDetails = useServerFn(checkoutDetails);
  const getPortal = useServerFn(subscriptionPortal);
  const qc = useQueryClient();
  const details = useQuery({
    queryKey: ["billing-price", environment, userId],
    queryFn: () => getDetails({ data: { environment } }),
    retry: false,
  });
  const subscriptions = useQuery({
    queryKey: ["subscription", userId, environment],
    queryFn: async () => {
      const result = await supabase
        .from("subscriptions")
        .select("*")
        .eq("user_id", userId)
        .eq("environment", environment)
        .order("updated_at", { ascending: false });
      if (result.error) throw new Error("Não foi possível verificar sua assinatura.");
      return result.data;
    },
    retry: false,
  });
  const checkout = useMutation({
    mutationFn: async () => {
      if (!details.data) throw new Error("Aguarde o carregamento do plano.");
      await openMonthlyCheckout(details.data);
    },
  });
  const portal = useMutation({
    mutationFn: async () => {
      const url = await getPortal({ data: { environment } });
      window.location.assign(url);
    },
  });
  const latest = subscriptions.data?.[0];
  const price = details.data
    ? new Intl.NumberFormat("pt-BR", { style: "currency", currency: details.data.currency }).format(
        Number(details.data.amount) / 100,
      )
    : "R$ 29,90";
  return (
    <main className="wrap">
      {environment === "sandbox" && (
        <div className="note" role="status">
          Modo de teste: nenhum dinheiro real é cobrado. Assinaturas de teste não liberam dados
          reais do app.
        </div>
      )}
      <section className="card">
        <h1>Sua assinatura</h1>
        <p className="price">
          {price} <small>/ mês</small>
        </p>
        <p>
          Controle suas cobranças e prepare mensagens para o WhatsApp. O pagamento confirmado libera
          o acesso automaticamente.
        </p>
        <p className="fine">
          A cobrança se renova mensalmente. Ao cancelar, você mantém acesso até o fim do período
          pago. Bloqueios do dono prevalecem sobre a assinatura.
        </p>
        {latest && (
          <p>
            Assinatura: {latest.status}.{" "}
            {latest.paid_until
              ? `Período pago até ${new Date(latest.paid_until).toLocaleDateString("pt-BR")}.`
              : "Aguardando confirmação do primeiro pagamento."}
          </p>
        )}
        {latest?.status === "past_due" && (
          <p role="alert">
            O pagamento da renovação falhou. Atualize seu meio de pagamento em “Gerenciar
            assinatura”.
          </p>
        )}
        {!latest || ["canceled", "paused"].includes(latest.status) ? (
          <button
            className="btn primary"
            disabled={
              !details.data ||
              checkout.isPending ||
              subscriptions.isPending ||
              !!subscriptions.error
            }
            onClick={() => checkout.mutate()}
          >
            {checkout.isPending ? "Abrindo pagamento…" : `Assinar por ${price}/mês`}
          </button>
        ) : (
          <p>
            Você já possui uma assinatura. Gerencie-a abaixo para evitar uma segunda contratação.
          </p>
        )}
        {latest && (
          <button className="btn" disabled={portal.isPending} onClick={() => portal.mutate()}>
            Gerenciar assinatura
          </button>
        )}
        <button
          className="btn"
          onClick={async () => {
            await Promise.all([
              subscriptions.refetch(),
              qc.invalidateQueries({ queryKey: ["access", userId] }),
            ]);
          }}
        >
          Já paguei — verificar acesso
        </button>
        <p className="sub">
          O retorno do checkout não comprova pagamento. A confirmação pode levar alguns instantes;
          atualize o acesso após concluir.
        </p>
        {[details.error, subscriptions.error, checkout.error, portal.error]
          .filter(Boolean)
          .map((error, index) => (
            <p role="alert" className="error" key={index}>
              {error?.message}
            </p>
          ))}
        <Link to="/app">Abrir minhas cobranças</Link>
      </section>
    </main>
  );
}
