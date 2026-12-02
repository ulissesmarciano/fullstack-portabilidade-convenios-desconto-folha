import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, className, to }: { children: ReactNode; className?: string; to: string }) => (
    <a className={className} href={to}>
      {children}
    </a>
  ),
}));

import { AppShell } from "./app-shell";

describe("AppShell", () => {
  it("renders navigation, page content, and footer", () => {
    render(
      <AppShell>
        <h1>Current page</h1>
      </AppShell>,
    );

    expect(screen.getByRole("navigation", { name: "Navegação principal" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Portabilidade" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Operações" })).toHaveAttribute("href", "/operacoes");
    expect(screen.getByRole("main")).toContainElement(
      screen.getByRole("heading", { name: "Current page" }),
    );
    expect(screen.getByText("Dados simulados · Nenhum envio externo")).toBeInTheDocument();
  });
});
