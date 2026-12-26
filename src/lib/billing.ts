import { z } from "zod";
export const billingEnvironment = z.enum(["sandbox", "live"]);
export type BillingEnvironment = z.infer<typeof billingEnvironment>;
export const monthlyPriceId = "cobra_monthly";
export function paidAccess(
  subscription: {
    environment: string;
    status: string;
    price_id: string;
    paid_until: string | null;
  },
  now: number,
) {
  return (
    subscription.environment === "live" &&
    subscription.price_id === monthlyPriceId &&
    ["active", "past_due", "canceled"].includes(subscription.status) &&
    subscription.paid_until !== null &&
    Date.parse(subscription.paid_until) > now
  );
}
export function paymentPeriod(
  transaction: {
    status: string;
    subscription_id: string | null;
    billing_period: { ends_at: string } | null;
  },
  subscriptionId: string,
) {
  return transaction.status === "completed" && transaction.subscription_id === subscriptionId
    ? (transaction.billing_period?.ends_at ?? null)
    : null;
}
