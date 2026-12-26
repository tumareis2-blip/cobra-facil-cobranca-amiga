import { createFileRoute } from "@tanstack/react-router";
import { billingEnvironment } from "@/lib/billing";
export const Route = createFileRoute("/api/public/payments/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const env = billingEnvironment.safeParse(new URL(request.url).searchParams.get("env"));
        if (!env.success) return new Response("Invalid environment", { status: 400 });
        const body = await request.text();
        const secret =
          process.env[
            env.data === "sandbox"
              ? "PAYMENTS_SANDBOX_WEBHOOK_SECRET"
              : "PAYMENTS_LIVE_WEBHOOK_SECRET"
          ];
        if (!secret) return new Response("Unavailable", { status: 503 });
        const { verifyPaymentSignature, handlePaymentEvent } = await import("@/lib/billing.server");
        if (
          !(await verifyPaymentSignature(
            body,
            request.headers.get("paddle-signature") ?? "",
            secret,
          ))
        )
          return new Response("Invalid signature", { status: 401 });
        try {
          await handlePaymentEvent(env.data, body);
          return Response.json({ received: true });
        } catch (error) {
          console.error("Payment event failed", error);
          return new Response("Retry delivery", { status: 500 });
        }
      },
    },
  },
});
