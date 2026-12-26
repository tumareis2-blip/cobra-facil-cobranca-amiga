export function getBillingEnvironment(): "sandbox" | "live" {
  return import.meta.env.VITE_PAYMENTS_CLIENT_TOKEN?.startsWith("test_") ? "sandbox" : "live";
}
export async function openMonthlyCheckout(details: {
  priceId: string;
  userId: string;
  email: string;
}) {
  const { initializePaddle } = await import("@paddle/paddle-js");
  const paddle = await initializePaddle({
    token: import.meta.env.VITE_PAYMENTS_CLIENT_TOKEN,
    environment: getBillingEnvironment(),
  });
  if (!paddle) throw new Error("Não foi possível abrir o pagamento. Tente novamente.");
  paddle.Checkout.open({
    items: [{ priceId: details.priceId, quantity: 1 }],
    customer: { email: details.email },
    customData: { userId: details.userId },
    settings: {
      displayMode: "overlay",
      successUrl: `${window.location.origin}/assinatura`,
      allowLogout: false,
      locale: "pt",
    },
  });
}
