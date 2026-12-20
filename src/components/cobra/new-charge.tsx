import { useEffect, useState, type FormEvent } from "react";
import { chargeSchema, daysFrom, parseAmount } from "@/lib/cobra";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { z } from "zod";
export function NewCharge({ userId }: { userId: string }) {
  const [due, setDue] = useState("");
  const [message, setMessage] = useState("");
  const [invalid, setInvalid] = useState(false);
  const qc = useQueryClient();
  useEffect(() => setDue(daysFrom(new Date(), 7)), []);
  const save = useMutation({
    mutationFn: async (data: z.infer<typeof chargeSchema>) => {
      const result = await supabase
        .from("charges")
        .insert({ ...chargeSchema.parse(data), user_id: userId })
        .select("id")
        .single();
      if (result.error) throw new Error("Não foi possível salvar a cobrança.");
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["collections", userId] });
    },
  });
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const data = {
      client: String(f.get("client") || ""),
      description: String(f.get("description") || ""),
      amount: parseAmount(String(f.get("amount") || "")),
      due,
      phone: String(f.get("phone") || ""),
    };
    let err = "";
    let field = "";
    if (!data.client.trim()) {
      err = "Informe o nome do cliente.";
      field = "client";
    } else if (!data.description.trim()) {
      err = "Descreva o serviço cobrado.";
      field = "description";
    } else if (!(data.amount > 0)) {
      err = "Informe um valor maior que zero, como 350,00.";
      field = "amount";
    } else if (!data.due) {
      err = "Escolha a data de vencimento.";
      field = "due";
    }
    const parsed = chargeSchema.safeParse(data);
    if (err || !parsed.success) {
      setMessage(err || parsed.error?.issues[0]?.message || "Confira os dados.");
      setInvalid(true);
      const control = form.elements.namedItem(field);
      if (control instanceof HTMLElement) control.focus();
      return;
    }
    try {
      await save.mutateAsync(parsed.data);
      form.reset();
      setDue(daysFrom(new Date(), 7));
      setMessage("Cobrança adicionada.");
      setInvalid(false);
    } catch {
      setMessage("Não foi possível salvar a cobrança. Confira sua conexão e tente novamente.");
      setInvalid(true);
    }
  }
  return (
    <section className="card" aria-labelledby="h-new">
      <h2 id="h-new">Nova cobrança</h2>
      <form noValidate onSubmit={(e) => void submit(e)}>
        <div className="f">
          <label htmlFor="client">Cliente</label>
          <input
            id="client"
            name="client"
            autoComplete="off"
            placeholder="Nome ou empresa"
            maxLength={120}
          />
        </div>
        <div className="f">
          <label htmlFor="desc">Serviço</label>
          <input
            id="desc"
            name="description"
            autoComplete="off"
            placeholder="Ex.: Logo e manual de marca"
            maxLength={300}
          />
        </div>
        <div className="f">
          <label htmlFor="amount">Valor (R$)</label>
          <input
            id="amount"
            name="amount"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0,00"
            maxLength={20}
          />
        </div>
        <div className="f">
          <label htmlFor="due">Vencimento</label>
          <input
            id="due"
            name="due"
            type="date"
            value={due}
            onChange={(e) => setDue(e.target.value)}
          />
        </div>
        <div className="f full">
          <label htmlFor="phone">WhatsApp do cliente (opcional)</label>
          <input
            id="phone"
            name="phone"
            inputMode="tel"
            autoComplete="off"
            placeholder="DDD + número, ex.: 11999990000"
            maxLength={40}
          />
        </div>
        <div className="f full">
          <div className={`status ${invalid ? "error" : ""}`} role={invalid ? "alert" : "status"}>
            {message}
          </div>
          <button className="btn primary" disabled={save.isPending}>
            {save.isPending ? "Salvando…" : "Adicionar cobrança"}
          </button>
        </div>
      </form>
    </section>
  );
}
