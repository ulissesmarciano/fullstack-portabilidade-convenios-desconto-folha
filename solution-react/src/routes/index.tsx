import { createFileRoute } from "@tanstack/react-router";

import { PortabilidadePage } from "@/features/portabilidade/pages/portabilidade-page";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Portabilidade | Central de Convênios" },
      {
        name: "description",
        content: "Autorize, selecione parcelas e acompanhe a portabilidade de convênios.",
      },
      { property: "og:title", content: "Portabilidade | Central de Convênios" },
      {
        property: "og:description",
        content: "Fluxo de portabilidade com autorização, agenda e acompanhamento.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PortabilidadePage,
});
