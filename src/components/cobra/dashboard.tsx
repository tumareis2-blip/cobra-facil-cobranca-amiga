import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CloudCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { brl, fmtDate, localDate, status, totals } from "@/lib/cobra";
import { collectionOptions } from "@/lib/cobra-data";
import { NewCharge } from "./new-charge";
import { ProfileForm } from "./profile";
import { MessagePanel } from "./message";
import { PriorityPanel } from "./priority";
const labels = { pendente: "A vencer", atrasada: "Atrasada", paga: "Paga" };
const filters = [
  { value: "todas", label: "Todas" },
  { value: "pendente", label: "A vencer" },
  { value: "atrasada", label: "Atrasadas" },
  { value: "paga", label: "Pagas" },
];
export function Dashboard({
  userId,
  filter,
  onFilter,
}: {
  userId: string;
  filter: string;
  onFilter: (filter: string) => void;
}) {
  const [today, setToday] = useState("");
  const [active, setActive] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [pix, setPix] = useState<string | null>(null);
  const [pixStatus, setPixStatus] = useState("");
  const qc = useQueryClient();
  const data = useQuery(collectionOptions(userId));
  useEffect(() => {
    const update = () => setToday(localDate(new Date()));
    update();
    window.addEventListener("focus", update);
    return () => window.removeEventListener("focus", update);
  }, []);
  const change = useMutation({
    mutationFn: async (action: {
      kind: "paid" | "delete" | "examples";
      id?: string;
      paid?: boolean;
    }) => {
      let result;
      if (action.kind === "examples")
        result = await supabase.from("charges").delete().eq("user_id", userId).eq("example", true);
      else if (action.kind === "delete")
        result = await supabase
          .from("charges")
          .delete()
          .eq("id", action.id || "")
          .select("id")
          .single();
      else
        result = await supabase
          .from("charges")
          .update({ paid: action.paid ?? false })
          .eq("id", action.id || "")
          .select("id")
          .single();
      if (result.error)
        throw new Error("Não foi possível atualizar suas cobranças. Tente novamente.");
    },
    onSuccess: async () => {
      setError("");
      setConfirmId(null);
      await qc.invalidateQueries({ queryKey: ["collections", userId] });
    },
    onError: () =>
      setError("Não foi possível atualizar suas cobranças. Confira sua conexão e tente novamente."),
  });
  const savePix = useMutation({
    scope: { id: `pix-${userId}` },
    mutationFn: async (value: string) => {
      const result = await supabase
        .from("profiles")
        .update({ pix: value.trim() })
        .eq("id", userId)
        .select("id")
        .single();
      if (result.error) throw new Error("Não foi possível salvar sua chave Pix.");
      return value.trim();
    },
    onSuccess: async () => {
      setPixStatus("Chave Pix salva.");
      await qc.invalidateQueries({ queryKey: ["collections", userId] });
    },
    onError: () => setPixStatus("Não foi possível salvar. Tente novamente."),
  });
  if (data.isPending || !today)
    return (
      <main className="wrap">
        <p role="status">Carregando suas cobranças…</p>
      </main>
    );
  if (data.error)
    return (
      <main className="wrap">
        <section className="card">
          <h1>Cobra Fácil</h1>
          <p className="error" role="alert">
            {data.error.message}
          </p>
          <button className="btn primary" onClick={() => void data.refetch()}>
            Tentar novamente
          </button>
        </section>
      </main>
    );
  const { charges, profile } = data.data;
  const total = totals(charges, today);
  const currentPix = pix ?? profile.pix;
  const rows = charges
    .filter((c) => filter === "todas" || status(c, today) === filter)
    .toSorted(
      (a, b) =>
        Number(a.paid) - Number(b.paid) || a.due.localeCompare(b.due) || a.id.localeCompare(b.id),
    );
  return (
    <main className="wrap">
      <header className="app-header">
        <h1>Cobra Fácil</h1>
        <p className="sub">Controle o que seus clientes devem e cobre com uma mensagem pronta.</p>
        <span className="cloud-tag">
          <CloudCheck aria-hidden="true" />
          Seus dados salvos na nuvem
        </span>
      </header>
      <section className="tiles" aria-label="Resumo">
        <div className="tile">
          <div className="l">A receber</div>
          <div className="v">{brl.format(total.open)}</div>
        </div>
        <div className="tile bad">
          <div className="l">Atrasado</div>
          <div className="v">{brl.format(total.late)}</div>
        </div>
        <div className="tile good">
          <div className="l">Recebido</div>
          <div className="v">{brl.format(total.paid)}</div>
        </div>
      </section>
      {charges.some((c) => c.example) && (
        <div className="note">
          <span>As cobranças marcadas como exemplo mostram como o app funciona.</span>
          <button
            className="btn small"
            disabled={change.isPending}
            onClick={() => {
              if (window.confirm("Confirma apagar todas as cobranças de exemplo?"))
                change.mutate({ kind: "examples" });
            }}
          >
            Apagar exemplos
          </button>
        </div>
      )}
      <NewCharge userId={userId} />
      <section className="card" aria-labelledby="h-pix">
        <h2 id="h-pix">Sua chave Pix</h2>
        <div className="f">
          <label htmlFor="pix">Entra automaticamente na mensagem de cobrança</label>
          <input
            id="pix"
            autoComplete="off"
            placeholder="CPF, e-mail, telefone ou chave aleatória"
            maxLength={200}
            value={currentPix}
            onChange={(e) => {
              setPix(e.target.value);
              setPixStatus("Alteração ainda não salva.");
            }}
            onBlur={() => {
              if (currentPix.trim() !== profile.pix) savePix.mutate(currentPix);
            }}
          />
        </div>
        <div className="save-row">
          <button
            className="btn small"
            disabled={savePix.isPending || currentPix.trim() === profile.pix}
            onClick={() => savePix.mutate(currentPix)}
          >
            {savePix.isPending ? "Salvando…" : "Salvar chave Pix"}
          </button>
          <span
            className={savePix.isError ? "error" : "status"}
            role={savePix.isError ? "alert" : "status"}
          >
            {pixStatus}
          </span>
        </div>
      </section>
      <section
        aria-labelledby="h-list"
        style={{ display: "flex", flexDirection: "column", gap: 12 }}
      >
        <h2 id="h-list">Cobranças</h2>
        <div className="tabs" role="group" aria-label="Filtrar cobranças">
          {filters.map((f) => (
            <button
              key={f.value}
              className="btn small"
              aria-pressed={filter === f.value}
              onClick={() => onFilter(f.value)}
            >
              {f.label}
            </button>
          ))}
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <ul className="list">
          {!rows.length && (
            <li className="empty">
              {charges.length
                ? "Nenhuma cobrança neste filtro."
                : "Nenhuma cobrança ainda. Adicione a primeira acima."}
            </li>
          )}
          {rows.map((c) => {
            const s = status(c, today);
            const open = active === c.id && !c.paid;
            return (
              <li key={c.id} className={`item ${open ? "open" : ""}`}>
                <div className="top">
                  <div className="who">
                    <b>{c.client}</b>
                    <span>{c.description}</span>
                  </div>
                  <div className="amt">{brl.format(c.amount)}</div>
                </div>
                <div className="meta">
                  <span className={`pill ${s}`}>{labels[s]}</span>
                  <span>Vence em {fmtDate(c.due)}</span>
                  {c.example && <span className="tag">exemplo</span>}
                </div>
                {s === "atrasada" && <PriorityPanel charge={c} today={today} />}
                <div className="acts">
                  {!c.paid && (
                    <button
                      className={`btn small ${open ? "" : "primary"}`}
                      aria-expanded={open}
                      onClick={() => setActive(open ? null : c.id)}
                    >
                      {open ? "Fechar mensagem" : "Cobrar no WhatsApp"}
                    </button>
                  )}
                  <button
                    className="btn small"
                    disabled={change.isPending}
                    onClick={() => {
                      if (
                        !window.confirm(
                          c.paid
                            ? "Confirma desfazer este pagamento?"
                            : "Confirma marcar esta cobrança como paga?",
                        )
                      )
                        return;
                      if (active === c.id) setActive(null);
                      change.mutate({ kind: "paid", id: c.id, paid: !c.paid });
                    }}
                  >
                    {c.paid ? "Desfazer pagamento" : "Marcar como paga"}
                  </button>
                  <button
                    className="btn small danger"
                    disabled={change.isPending}
                    onClick={() => {
                      if (confirmId === c.id) {
                        if (active === c.id) setActive(null);
                        change.mutate({ kind: "delete", id: c.id });
                      } else setConfirmId(c.id);
                    }}
                  >
                    {confirmId === c.id ? "Confirmar exclusão" : "Excluir"}
                  </button>
                  {confirmId === c.id && (
                    <button className="btn small" onClick={() => setConfirmId(null)}>
                      Cancelar
                    </button>
                  )}
                </div>
                {open && (
                  <MessagePanel key={c.id} charge={c} pix={currentPix.trim()} today={today} />
                )}
              </li>
            );
          })}
        </ul>
      </section>
      <ProfileForm key={profile.id} profile={profile} />
    </main>
  );
}
