import { z } from "zod";
import { monthlyPriceId, paymentPeriod, type BillingEnvironment } from "./billing";
const priceSchema = z.object({
  id: z.string(),
  status: z.literal("active"),
  unit_price: z.object({ amount: z.string(), currency_code: z.string() }),
  billing_cycle: z.object({ interval: z.literal("month"), frequency: z.literal(1) }),
  quantity: z.object({ minimum: z.literal(1), maximum: z.literal(1) }),
});
const subscriptionSchema = z.object({
  id: z.string(),
  customer_id: z.string(),
  status: z.string(),
  custom_data: z.object({ userId: z.string().uuid() }),
  updated_at: z.string().datetime(),
  items: z
    .array(z.object({ price: z.object({ id: z.string() }), quantity: z.literal(1) }))
    .length(1),
});
const transactionSchema = z.object({
  id: z.string(),
  status: z.string(),
  subscription_id: z.string().nullable(),
  customer_id: z.string(),
  custom_data: z.object({ userId: z.string().uuid() }),
  billing_period: z.object({ ends_at: z.string().datetime() }).nullable(),
  items: z
    .array(
      z.object({
        price: z.object({
          id: z.string(),
          unit_price: z.object({ amount: z.string(), currency_code: z.string() }),
        }),
        quantity: z.literal(1),
      }),
    )
    .length(1),
});
export async function billingRequest(
  env: BillingEnvironment,
  path: string,
  init?: RequestInit,
): Promise<unknown> {
  const connection =
    process.env[env === "sandbox" ? "PADDLE_SANDBOX_API_KEY" : "PADDLE_LIVE_API_KEY"];
  const key = process.env["LOVABLE_API_KEY"];
  if (!connection || !key) throw new Error("Pagamentos ainda não configurados.");
  const response = await fetch(`https://connector-gateway.lovable.dev/paddle${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "X-Connection-Api-Key": connection,
      "Lovable-API-Key": key,
    },
  });
  if (!response.ok) {
    const body = await response.text();
    console.error("Payments request failed", response.status, body);
    throw new Error(
      `Não foi possível consultar os pagamentos (${response.status}). Tente novamente.`,
    );
  }
  return response.json();
}
export async function getMonthlyPrice(env: BillingEnvironment) {
  const result = z
    .object({ data: z.array(priceSchema) })
    .parse(await billingRequest(env, `/prices?external_id=${monthlyPriceId}`));
  const price = result.data[0];
  if (!price) throw new Error("A assinatura mensal ainda está sendo configurada.");
  return price;
}
export async function verifyPaymentSignature(
  body: string,
  signature: string,
  secret: string,
  now = Date.now(),
) {
  const timestamp = /(?:^|;)ts=(\d+)(?:;|$)/.exec(signature)?.[1];
  const hashes = [...signature.matchAll(/(?:^|;)h1=([a-f0-9]{64})(?=;|$)/g)].map((m) => m[1]);
  if (!timestamp || Math.abs(now / 1000 - Number(timestamp)) > 300) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signed = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`${timestamp}:${body}`),
  );
  const expected = Array.from(new Uint8Array(signed), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  return hashes.some((hash) => {
    if (!hash || hash.length !== expected.length) return false;
    let difference = 0;
    for (let i = 0; i < expected.length; i++)
      difference |= expected.charCodeAt(i) ^ hash.charCodeAt(i);
    return difference === 0;
  });
}
export async function syncPayment(
  env: BillingEnvironment,
  subscriptionId: string,
  transactionId?: string,
  expectedUser?: string,
) {
  const subscription = z
    .object({ data: subscriptionSchema })
    .parse(await billingRequest(env, `/subscriptions/${subscriptionId}`)).data;
  if (expectedUser && subscription.custom_data.userId !== expectedUser)
    throw new Error("Assinatura sem acesso.");
  const price = await getMonthlyPrice(env);
  if (subscription.items[0]?.price.id !== price.id)
    throw new Error("Plano de assinatura inválido.");
  let paidUntil: string | null = null;
  if (transactionId) {
    const transaction = z
      .object({ data: transactionSchema })
      .parse(await billingRequest(env, `/transactions/${transactionId}`)).data;
    const item = transaction.items[0];
    if (
      transaction.custom_data.userId !== subscription.custom_data.userId ||
      transaction.customer_id !== subscription.customer_id ||
      item?.price.id !== price.id ||
      item.price.unit_price.amount !== price.unit_price.amount ||
      item.price.unit_price.currency_code !== price.unit_price.currency_code
    )
      throw new Error("Pagamento não corresponde à assinatura.");
    paidUntil = paymentPeriod(transaction, subscription.id);
  }
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const saved = await supabaseAdmin.rpc("record_subscription", {
    p_id: subscription.id,
    p_user: subscription.custom_data.userId,
    p_customer: subscription.customer_id,
    p_price: monthlyPriceId,
    p_status: subscription.status,
    p_env: env,
    ...(paidUntil ? { p_paid_until: paidUntil } : {}),
    p_event_at: subscription.updated_at,
  });
  if (saved.error)
    throw new Error("Não foi possível registrar a assinatura.", { cause: saved.error });
}
export async function handlePaymentEvent(env: BillingEnvironment, body: string) {
  const event = z
    .object({
      event_type: z.string(),
      data: z.object({
        id: z.string().regex(/^(sub|txn)_[a-z0-9]+$/),
        subscription_id: z
          .string()
          .regex(/^sub_[a-z0-9]+$/)
          .nullish(),
      }),
    })
    .parse(JSON.parse(body));
  if (event.event_type === "transaction.completed" && event.data.subscription_id)
    await syncPayment(env, event.data.subscription_id, event.data.id);
  else if (
    ["subscription.created", "subscription.updated", "subscription.canceled"].includes(
      event.event_type,
    )
  )
    await syncPayment(env, event.data.id);
}
