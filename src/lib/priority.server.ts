import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import { prioritySchema } from "./priority";

export async function generatePriority(facts: { amountBRL: number; daysOverdue: number }) {
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6.1-sol",
      instructions:
        "Você prioriza cobranças atrasadas. Retorne score inteiro de 0 a 100 (maior = mais urgente) e reason curta em português, citando apenas valor e dias de atraso fornecidos. Considere atraso como fator principal e valor como secundário. Não invente probabilidade de pagamento, perfil do cliente, juros ou ameaças. Não proponha nem execute ações. É uma sugestão para revisão humana.",
      input: JSON.stringify(facts),
      text: {
        format: {
          type: "json_schema",
          name: "charge_priority",
          strict: true,
          schema: {
            type: "object",
            properties: {
              score: { type: "integer", minimum: 0, maximum: 100 },
              reason: { type: "string", maxLength: 400 },
            },
            required: ["score", "reason"],
            additionalProperties: false,
          },
        },
      },
    });
    let text = "";
    let completed = false;
    let refused = false;
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") text += event.delta;
      if (event.type === "response.refusal.delta") refused = true;
      if (event.type === "response.completed") completed = true;
    }
    if (!completed || refused) throw new Error("Análise não concluída.");
    return prioritySchema.parse(JSON.parse(text));
  } catch (error) {
    if (error instanceof GatewayError)
      console.error("Priority gateway failure", { code: error.code, ids: error.ids });
    throw new Error(
      "Não foi possível concluir a análise. Nenhuma ação foi executada; tente novamente quando quiser.",
      { cause: error },
    );
  }
}
