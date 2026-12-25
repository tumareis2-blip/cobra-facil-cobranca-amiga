import { describe, expect, it } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { MessagePanel } from "@/components/cobra/message";
import type { Charge } from "@/lib/cobra";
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
describe("Mensagem editável", () => {
  it("atualiza Pix só enquanto o usuário não editou a mensagem", () => {
    const view = render(<MessagePanel charge={charge} pix="pix-original" today="2026-12-20" />);
    const text = view.getByRole("textbox");
    if (!(text instanceof HTMLTextAreaElement)) throw new Error("Expected message textarea");
    expect(text.value).toContain("Chave Pix: pix-original");
    view.rerender(<MessagePanel charge={charge} pix="pix-novo" today="2026-12-20" />);
    expect(text.value).toContain("Chave Pix: pix-novo");
    fireEvent.change(text, { target: { value: "Mensagem pessoal" } });
    view.rerender(<MessagePanel charge={charge} pix="outro-pix" today="2026-12-20" />);
    expect(text).toHaveValue("Mensagem pessoal");
  });
});
