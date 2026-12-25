import { describe, it, expect } from "vitest";
import { buildMessage, parseAmount, status, totals, waLink, type Charge } from "@/lib/cobra";
const charge: Charge = {
  id: "c1",
  user_id: "u1",
  client: "Marina Costa",
  description: "Identidade visual",
  amount: 1200,
  due: "2026-12-25",
  phone: "",
  paid: false,
  example: false,
  created_at: "2026-12-20T00:00:00Z",
  priority_score: null,
  priority_reason: null,
  priority_date: null,
};
describe("Regras originais do Cobra Fácil", () => {
  it("vencimento de hoje ainda está a vencer", () =>
    expect(status({ ...charge, due: "2026-12-20" }, "2026-12-20")).toBe("pendente"));
  it("vencimento passado é atrasado", () =>
    expect(status({ ...charge, due: "2026-12-19" }, "2026-12-20")).toBe("atrasada"));
  it("paga não é atrasada", () =>
    expect(status({ ...charge, due: "2026-12-19", paid: true }, "2026-12-20")).toBe("paga"));
  it("a receber inclui atrasadas, recebido só pagas", () =>
    expect(
      totals(
        [
          charge,
          { ...charge, amount: 800, due: "2026-12-19" },
          { ...charge, amount: 450, paid: true },
        ],
        "2026-12-20",
      ),
    ).toEqual({ open: 2000, late: 800, paid: 450 }));
  it("preserva mensagem a vencer e Pix", () =>
    expect(buildMessage(charge, "pix@teste.com", "2026-12-20")).toBe(
      'Oi, Marina! Passando para lembrar da cobrança de "Identidade visual", no valor de R$ 1.200,00, com vencimento em 25/12/2026.\n\nChave Pix: pix@teste.com\n\nQuando fizer o pagamento, me envia o comprovante por aqui. Qualquer dúvida, é só chamar!',
    ));
  it("preserva texto de atraso", () =>
    expect(buildMessage({ ...charge, due: "2026-12-19" }, "", "2026-12-20")).toContain(
      "venceu em 19/12/2026.",
    ));
  it("remove zeros e acrescenta país em número brasileiro", () =>
    expect(waLink("0011 99999-0000", "Oi!")).toBe("https://wa.me/5511999990000?text=Oi!"));
  it("não duplica 55 de número internacional", () =>
    expect(waLink("5511999990000", "Oi")).toBe("https://wa.me/5511999990000?text=Oi"));
  it("sem número permite escolher contato", () =>
    expect(waLink("", "Oi Marina!")).toBe("https://wa.me/?text=Oi%20Marina!"));
  it("valor brasileiro é convertido", () => expect(parseAmount("R$ 1.200,50")).toBe(1200.5));
  it("valor inválido não é aceito parcialmente", () => expect(parseAmount("350abc")).toBeNaN());
});
