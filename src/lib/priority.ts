import { z } from "zod";
import { status, type Charge } from "./cobra";

export const prioritySchema = z.object({
  score: z.number().int().min(0).max(100),
  reason: z.string().trim().min(1).max(400),
});
export function hasCurrentPriority(charge: Charge, today: string) {
  return (
    status(charge, today) === "atrasada" &&
    charge.priority_date === today &&
    charge.priority_score !== null &&
    Boolean(charge.priority_reason)
  );
}
export function priorityFacts(charge: Pick<Charge, "amount" | "due" | "paid">, today: string) {
  if (status(charge, today) !== "atrasada")
    throw new Error("Somente cobranças atrasadas podem ser analisadas.");
  return {
    amountBRL: charge.amount,
    daysOverdue: Math.round((Date.parse(today) - Date.parse(charge.due)) / 86400000),
  };
}
