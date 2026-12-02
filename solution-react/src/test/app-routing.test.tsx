import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { Route as OperacoesRoute } from "@/routes/operacoes";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("matches /operacoes instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/operacoes");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("defines metadata for the operations route", async () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const matches = router.matchRoutes("/operacoes");
    const match = matches.find((candidate) => candidate.routeId === "/operacoes")!;
    const head = await OperacoesRoute.options.head?.({ match, matches: [match], params: {} });

    expect(head?.meta).toContainEqual({ title: "Operações | Central de Convênios" });
    expect(head?.meta).toContainEqual({
      name: "description",
      content: "Consulte protocolos e acompanhe operações de portabilidade desta sessão.",
    });
  });
});
