import { useRef, useState } from "react";
import { buildMessage, digits, waLink, type Charge } from "@/lib/cobra";
import { WhatsAppIcon } from "./whatsapp";
export function MessagePanel({
  charge,
  pix,
  today,
}: {
  charge: Charge;
  pix: string;
  today: string;
}) {
  const [edited, setEdited] = useState<string | null>(null);
  const [copyStatus, setCopyStatus] = useState("");
  const textarea = useRef<HTMLTextAreaElement>(null);
  const text = edited ?? buildMessage(charge, pix, today);
  async function copy() {
    if (!window.confirm("Confirma copiar esta mensagem de cobrança?")) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus("Mensagem copiada.");
    } catch {
      textarea.current?.focus();
      textarea.current?.select();
      setCopyStatus("Selecione o texto e copie.");
    }
  }
  return (
    <div className="msg-panel">
      <h3>💬 Mensagem de cobrança</h3>
      <label className="sub" htmlFor={`msg-${charge.id}`}>
        {digits(charge.phone).length >= 10
          ? `Para ${charge.client} (${charge.phone}). Edite se quiser e envie.`
          : "Sem número cadastrado: o WhatsApp vai pedir para você escolher o contato."}
      </label>
      <textarea
        ref={textarea}
        id={`msg-${charge.id}`}
        value={text}
        maxLength={4000}
        onChange={(e) => setEdited(e.target.value)}
      />
      <a
        className="btn wa"
        href={waLink(charge.phone, text)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(event) => {
          if (
            !window.confirm(
              "Confirma abrir o WhatsApp com esta mensagem? Revise o destinatário e confirme o envio no WhatsApp.",
            )
          )
            event.preventDefault();
        }}
      >
        <WhatsAppIcon />
        Enviar no WhatsApp
      </a>
      <div className="msg-row">
        <button className="btn small" onClick={() => void copy()}>
          Copiar mensagem
        </button>
      </div>
      <span className="status" role="status">
        {copyStatus}
      </span>
    </div>
  );
}
