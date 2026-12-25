import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { priorityFacts } from "./priority";

export const analyzePriority = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid(), confirmed: z.literal(true) }))
  .handler(async ({ data, context }) => {
    const allowed = await context.supabase.rpc("is_authorized");
    if (allowed.error || !allowed.data) throw new Error("Seu acesso não está autorizado.");
    const result = await context.supabase
      .from("charges")
      .select("*")
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .single();
    if (result.error) throw new Error("Cobrança não encontrada ou sem acesso.");
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(
      new Date(),
    );
    const facts = priorityFacts(result.data, today);
    const { generatePriority } = await import("./priority.server");
    const priority = await generatePriority(facts);
    const saved = await context.supabase
      .from("charges")
      .update({
        priority_score: priority.score,
        priority_reason: priority.reason,
        priority_date: today,
      })
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .eq("paid", false)
      .eq("due", result.data.due)
      .eq("amount", result.data.amount)
      .select("id")
      .single();
    if (saved.error)
      throw new Error(
        "A cobrança mudou ou seu acesso foi removido. Atualize a lista antes de analisar novamente.",
      );
    return { score: priority.score, reason: priority.reason };
  });
