import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { billingEnvironment } from "./billing";
export const checkoutDetails = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ environment: billingEnvironment }))
  .handler(async ({ data, context }) => {
    const { getMonthlyPrice } = await import("./billing.server");
    const price = await getMonthlyPrice(data.environment);
    const email = typeof context.claims["email"] === "string" ? context.claims["email"] : "";
    return {
      priceId: price.id,
      userId: context.userId,
      email,
      amount: price.unit_price.amount,
      currency: price.unit_price.currency_code,
    };
  });
export const subscriptionPortal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ environment: billingEnvironment }))
  .handler(async ({ data, context }) => {
    const row = await context.supabase
      .from("subscriptions")
      .select("paddle_customer_id,paddle_subscription_id")
      .eq("environment", data.environment)
      .eq("user_id", context.userId)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (row.error || !row.data) throw new Error("Assinatura não encontrada.");
    const { billingRequest } = await import("./billing.server");
    const result = z
      .object({
        data: z.object({ urls: z.object({ general: z.object({ overview: z.string().url() }) }) }),
      })
      .parse(
        await billingRequest(
          data.environment,
          `/customers/${row.data.paddle_customer_id}/portal-sessions`,
          {
            method: "POST",
            body: JSON.stringify({ subscription_ids: [row.data.paddle_subscription_id] }),
          },
        ),
      );
    return result.data.urls.general.overview;
  });
