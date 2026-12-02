import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
import { createElement, type ComponentType, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { Route } from "./__root";
import { routeTree } from "@/routeTree.gen";

vi.mock("@tanstack/react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-router")>();
  return {
    ...actual,
    HeadContent: () => null,
    Scripts: () => null,
  };
});

vi.mock("@/app/layouts/app-shell", () => ({
  AppShell: ({ children }: { children: ReactNode }) => (
    <div data-testid="app-shell">{children}</div>
  ),
}));

vi.mock("@/features/portabilidade/pages/operacoes-page", async () => {
  const { useQueryClient } = await import("@tanstack/react-query");
  const { useOperacoes } = await import("@/features/portabilidade/context");

  return {
    OperacoesPage: () => {
      const queryClient = useQueryClient();
      const { operacoes } = useOperacoes();
      return (
        <div data-testid="route-content">
          Operações da rota: {queryClient ? "Query client ativo" : "Query client ausente"};{" "}
          {operacoes.length} registros
        </div>
      );
    },
  };
});

vi.mock("@/features/portabilidade/pages/portabilidade-page", () => ({
  PortabilidadePage: () => <div data-testid="route-content">Portabilidade da rota</div>,
}));

describe("root route", () => {
  it("defines the document metadata and shared assets", async () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const match = router.matchRoutes("/").find((candidate) => candidate.routeId === "__root__")!;
    const head = await Route.options.head?.({ match, matches: [match], params: {} });

    expect(head?.meta).toContainEqual({ title: "Central de Convênios" });
    expect(head?.meta).toContainEqual({
      name: "description",
      content: "Portabilidade de convênios de desconto em folha.",
    });
    expect(head?.links).toContainEqual({
      rel: "icon",
      href: "/favicon.ico",
      type: "image/x-icon",
    });
  });

  it("renders nested routes inside the shared app shell", async () => {
    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
      history: createMemoryHistory({ initialEntries: ["/operacoes"] }),
    });

    render(<RouterProvider router={router} />);

    expect(await screen.findByTestId("route-content")).toHaveTextContent(
      "Operações da rota: Query client ativo; 0 registros",
    );
    expect(screen.getByTestId("app-shell")).toContainElement(screen.getByTestId("route-content"));
  });

  it("renders the document shell with the Brazilian Portuguese locale", () => {
    const { shellComponent } = Route.options as typeof Route.options & {
      shellComponent: ComponentType<{ children: ReactNode }>;
    };
    const markup = renderToStaticMarkup(
      createElement(shellComponent, { children: <span>Root content</span> }),
    );

    expect(markup).toContain('<html lang="pt-BR">');
    expect(markup).toContain("<head></head>");
    expect(markup).toContain("<body><span>Root content</span></body>");
  });
});
