import { createFileRoute } from "@tanstack/react-router";
import { AccessGate } from "@/components/cobra/access";
import { Dashboard } from "@/components/cobra/dashboard";
import { pageHead } from "@/lib/cobra";
export const Route = createFileRoute("/app")({
  validateSearch: (search: Record<string, unknown>): { filter?: string } =>
    typeof search["filter"] === "string" ? { filter: search["filter"] } : {},
  head: () => ({
    ...pageHead(
      "Suas cobranças — Cobra Fácil",
      "Controle seus recebimentos e prepare mensagens para o WhatsApp.",
    ),
    meta: [
      ...pageHead(
        "Suas cobranças — Cobra Fácil",
        "Controle seus recebimentos e prepare mensagens para o WhatsApp.",
      ).meta,
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: App,
});
function App() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const filter = ["todas", "pendente", "atrasada", "paga"].includes(search.filter || "")
    ? search.filter || "todas"
    : "todas";
  return (
    <AccessGate>
      {(user) => (
        <Dashboard
          userId={user.id}
          filter={filter}
          onFilter={(value) => void navigate({ to: ".", search: { filter: value } })}
        />
      )}
    </AccessGate>
  );
}
