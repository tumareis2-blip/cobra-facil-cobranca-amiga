import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
export type Charge = Database["public"]["Tables"]["charges"]["Row"];
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export function formText(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
}
export function localDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function daysFrom(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return localDate(next);
}
export function status(c: Pick<Charge, "paid" | "due">, today: string) {
  return c.paid ? "paga" : c.due < today ? "atrasada" : "pendente";
}
export function fmtDate(s: string) {
  const [y, m, d] = s.split("-");
  return `${d}/${m}/${y}`;
}
export function parseAmount(value: string) {
  let v = value.trim().replace(/[R$\s]/g, "");
  if (v.includes(",")) v = v.replace(/\./g, "").replace(",", ".");
  return /^\d+(\.\d{1,2})?$/.test(v) ? Number(v) : NaN;
}
export function digits(phone: string) {
  return phone.replace(/\D/g, "").replace(/^0+/, "");
}
export function waLink(phone: string, text: string) {
  const d = digits(phone);
  const base =
    d.length >= 10 ? `https://wa.me/${d.length <= 11 ? "55" : ""}${d}` : "https://wa.me/";
  return `${base}?text=${encodeURIComponent(text)}`;
}
export function buildMessage(
  c: Pick<Charge, "client" | "description" | "amount" | "due" | "paid">,
  pix: string,
  today: string,
) {
  const first = c.client.split(" ")[0] || "tudo bem";
  const late = status(c, today) === "atrasada";
  let m = `Oi, ${first}! `;
  m += late
    ? `Passando para lembrar que a cobrança de "${c.description}", no valor de ${brl.format(c.amount)}, venceu em ${fmtDate(c.due)}.`
    : `Passando para lembrar da cobrança de "${c.description}", no valor de ${brl.format(c.amount)}, com vencimento em ${fmtDate(c.due)}.`;
  if (pix) m += `\n\nChave Pix: ${pix}`;
  return (
    m +
    "\n\nQuando fizer o pagamento, me envia o comprovante por aqui. Qualquer dúvida, é só chamar!"
  );
}
export function totals(charges: Charge[], today: string) {
  return charges.reduce(
    (t, c) => {
      const s = status(c, today);
      if (s === "paga") t.paid += c.amount;
      else {
        t.open += c.amount;
        if (s === "atrasada") t.late += c.amount;
      }
      return t;
    },
    { open: 0, late: 0, paid: 0 },
  );
}
export const chargeSchema = z.object({
  client: z.string().trim().min(1, "Informe o nome do cliente.").max(120),
  description: z.string().trim().min(1, "Descreva o serviço cobrado.").max(300),
  amount: z.number().positive("Informe um valor maior que zero, como 350,00.").max(9999999999.99),
  due: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Escolha a data de vencimento."),
  phone: z.string().trim().max(40),
});
export const profileSchema = z.object({
  name: z.string().trim().max(120),
  phone: z.string().trim().max(40),
});
export function pageHead(title: string, description: string) {
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
