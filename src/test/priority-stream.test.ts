import { describe, expect, it, vi } from "vitest";
import { generatePriority } from "@/lib/priority.server";
const { stream } = vi.hoisted(() => ({ stream: vi.fn() }));
vi.mock("@lovable.dev/ai-gateway", () => ({
  streamResponse: stream,
  GatewayError: class extends Error {},
}));
async function* events(completed: boolean) {
  yield {
    type: "response.output_text.delta",
    delta: '{"score":75,"reason":"24 dias de atraso e R$ 900."}',
  };
  if (completed) yield { type: "response.completed" };
}
describe("Resultado do AI Gateway", () => {
  it("aceita apenas resultado validado e concluído", async () => {
    stream.mockResolvedValue(events(true));
    await expect(generatePriority({ amountBRL: 900, daysOverdue: 24 })).resolves.toEqual({
      score: 75,
      reason: "24 dias de atraso e R$ 900.",
    });
  });
  it("não usa resultado parcial nem repete a geração", async () => {
    stream.mockClear();
    stream.mockResolvedValue(events(false));
    await expect(generatePriority({ amountBRL: 900, daysOverdue: 24 })).rejects.toThrow(
      "Nenhuma ação foi executada",
    );
    expect(stream).toHaveBeenCalledTimes(1);
  });
});
