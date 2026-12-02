import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const operacoesMock = vi.hoisted(() => ({
  atualizar: vi.fn(),
}));

vi.mock("../context", () => ({
  useOperacoes: () => ({ atualizar: operacoesMock.atualizar }),
}));

import type { Operacao } from "../context";
import { OperationResult } from "./operation-result";

const operation: Operacao = {
  protocolo: "PROTO-001",
  beneficiarioId: "BEN001",
  valor: 150,
  quantidade: 1,
  criadaEm: "2026-01-10T12:00:00.000Z",
  resultado: { status: "PENDENTE", retryAfter: 2 },
};

const previousClipboard = Object.getOwnPropertyDescriptor(navigator, "clipboard");

function renderResult(overrides: Partial<Operacao> = {}) {
  return render(<OperationResult operacao={{ ...operation, ...overrides }} />);
}

function stubClipboard(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
}

describe("OperationResult", () => {
  beforeEach(() => {
    operacoesMock.atualizar.mockReset().mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (previousClipboard) {
      Object.defineProperty(navigator, "clipboard", previousClipboard);
    } else {
      Reflect.deleteProperty(navigator, "clipboard");
    }
  });

  it("shows pending status and lets the user refresh it", async () => {
    let resolveUpdate!: () => void;
    operacoesMock.atualizar.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveUpdate = resolve;
      }),
    );
    renderResult();

    expect(
      screen.getByRole("heading", { name: "Solicitação em processamento" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Consulta automática a cada 2 segundos.")).toBeInTheDocument();

    const refresh = screen.getByRole("button", { name: "Atualizar status" });
    fireEvent.click(refresh);

    expect(refresh).toBeDisabled();
    expect(operacoesMock.atualizar).toHaveBeenCalledWith("PROTO-001");

    await act(async () => resolveUpdate());

    await waitFor(() => expect(refresh).toBeEnabled());
  });

  it("shows an error and pauses automatic status guidance when refresh previously failed", () => {
    renderResult({ erro: "Central indisponível" });

    expect(screen.getByRole("alert")).toHaveTextContent("Central indisponível");
    expect(
      screen.getByText("A consulta automática foi pausada. Tente atualizar."),
    ).toBeInTheDocument();
  });

  it("shows confirmation fallback text when no rejection reason is provided", () => {
    renderResult({
      resultado: { status: "CONFIRMADA", motivoRejeicao: null },
    });

    expect(screen.getByRole("heading", { name: "Portabilidade confirmada" })).toBeInTheDocument();
    expect(screen.getByText("A operação foi concluída com sucesso.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Atualizar status" })).not.toBeInTheDocument();
  });

  it("shows the rejection reason", () => {
    renderResult({
      resultado: { status: "REJEITADA", motivoRejeicao: "Convênio não elegível" },
    });

    expect(screen.getByRole("heading", { name: "Portabilidade rejeitada" })).toBeInTheDocument();
    expect(screen.getByText("Convênio não elegível")).toBeInTheDocument();
  });

  it("shows the integration error state", () => {
    renderResult({
      resultado: { status: "ERRO", motivoRejeicao: "Protocolo não encontrado na Central" },
    });

    expect(
      screen.getByRole("heading", { name: "Erro ao processar portabilidade" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Protocolo não encontrado na Central")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Atualizar status" })).not.toBeInTheDocument();
  });

  it("copies the protocol and changes the action label on success", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubClipboard(writeText);
    renderResult();

    fireEvent.click(screen.getByRole("button", { name: "Copiar protocolo" }));

    expect(writeText).toHaveBeenCalledWith("PROTO-001");
    expect(await screen.findByTitle("Copiado")).toBeInTheDocument();
  });

  it("keeps the copy action unchanged when clipboard writing fails", async () => {
    const writeText = vi.fn().mockRejectedValue(new Error("Clipboard unavailable"));
    stubClipboard(writeText);
    renderResult();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copiar protocolo" }));
      await Promise.resolve();
    });

    expect(writeText).toHaveBeenCalledWith("PROTO-001");
    expect(screen.getByRole("button", { name: "Copiar protocolo" })).toHaveAttribute(
      "title",
      "Copiar protocolo",
    );
  });
});
