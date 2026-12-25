import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PriorityPanel } from "@/components/cobra/priority";
import { priorityFacts, prioritySchema, hasCurrentPriority } from "@/lib/priority";
import type { Charge } from "@/lib/cobra";
const { analyze } = vi.hoisted(() => ({ analyze: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: () => analyze }));
vi.mock("@/lib/priority.functions", () => ({ analyzePriority: vi.fn() }));
const charge: Charge = {
  id: "00000000-0000-4000-8000-000000000001",
  user_id: "u",
  client: "Cliente",
  description: "Serviço",
  amount: 900,
  due: "2026-12-01",
  paid: false,
  phone: "",
  example: false,
  created_at: "",
  priority_score: 80,
  priority_reason: "Valor de R$ 900 com 24 dias de atraso.",
  priority_date: "2026-12-25",
};
beforeEach(() => {
  analyze.mockReset();
});
describe("Prioridade e revisão humana", () => {
  it("envia apenas valor e dias de atraso, sem dados pessoais", () => {
    expect(priorityFacts(charge, "2026-12-25")).toEqual({ amountBRL: 900, daysOverdue: 24 });
  });
  it("não analisa cobranças pagas ou a vencer", () => {
    expect(() => priorityFacts({ ...charge, paid: true }, "2026-12-25")).toThrow();
    expect(() => priorityFacts({ ...charge, due: "2026-12-25" }, "2026-12-25")).toThrow();
  });
  it("rejeita pontuação fora de 0 a 100 e motivo vazio", () => {
    expect(prioritySchema.safeParse({ score: 101, reason: "motivo" }).success).toBe(false);
    expect(prioritySchema.safeParse({ score: 80, reason: " " }).success).toBe(false);
  });
  it("oculta análise antiga e de cobrança paga", () => {
    expect(hasCurrentPriority(charge, "2026-12-25")).toBe(true);
    expect(hasCurrentPriority(charge, "2026-12-26")).toBe(false);
    expect(hasCurrentPriority({ ...charge, paid: true }, "2026-12-25")).toBe(false);
  });
  it("mostra pontuação/motivo e só chama IA após confirmação", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    analyze.mockResolvedValue({ score: 80, reason: charge.priority_reason });
    const view = render(
      <QueryClientProvider client={new QueryClient()}>
        <PriorityPanel charge={charge} today="2026-12-25" />
      </QueryClientProvider>,
    );
    expect(view.getByText("Prioridade: 80/100")).toBeVisible();
    expect(view.getByText(charge.priority_reason || "")).toBeVisible();
    fireEvent.click(view.getByRole("button", { name: "Atualizar prioridade com IA" }));
    expect(analyze).not.toHaveBeenCalled();
    confirm.mockReturnValue(true);
    fireEvent.click(view.getByRole("button", { name: "Atualizar prioridade com IA" }));
    await waitFor(() =>
      expect(analyze).toHaveBeenCalledWith({ data: { id: charge.id, confirmed: true } }),
    );
    confirm.mockRestore();
  });
});
