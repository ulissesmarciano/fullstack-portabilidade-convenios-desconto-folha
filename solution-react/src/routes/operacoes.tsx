import { createFileRoute } from "@tanstack/react-router";

import { OperacoesPage } from "@/features/portabilidade/pages/operacoes-page";

export const Route = createFileRoute("/operacoes")({
  head: () => ({
    meta: [
      { title: "Operações | Central de Convênios" },
      {
        name: "description",
        content: "Consulte protocolos e acompanhe operações de portabilidade desta sessão.",
      },
      { property: "og:title", content: "Operações | Central de Convênios" },
      {
        property: "og:description",
        content: "Consulta de protocolos, confirmação e rejeição de operações.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OperacoesPage,
});
