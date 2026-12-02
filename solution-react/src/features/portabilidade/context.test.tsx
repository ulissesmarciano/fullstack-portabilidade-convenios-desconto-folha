import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const centralMock = vi.hoisted(() => ({
  autorizar: vi.fn(),
  agenda: vi.fn(),
  criar: vi.fn(),
  consultar: vi.fn(),
}));

vi.mock("./service", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./service")>()),
  central: centralMock,
}));

import { OperacoesProvider, useOperacoes, type Operacao } from "./context";

const firstOperation: Operacao = {
  protocolo: "PROTO-001",
  beneficiarioId: "BEN001",
  valor: 150,
  quantidade: 1,
  criadaEm: "2026-01-10T12:00:00.000Z",
  resultado: { status: "CONFIRMADA", motivoRejeicao: null },
};

const secondOperation: Operacao = {
  ...firstOperation,
  protocolo: "PROTO-002",
  resultado: { status: "CONFIRMADA", motivoRejeicao: null },
};

const pendingOperations: Operacao[] = [
  {
    ...firstOperation,
    resultado: { status: "PENDENTE", retryAfter: 5 },
  },
  {
    ...secondOperation,
    resultado: { status: "PENDENTE", retryAfter: 2 },
  },
];

function OperationsHarness() {
  const { operacoes, adicionar, atualizar } = useOperacoes();

  return (
    <>
      <button
        onClick={() => {
          adicionar(firstOperation);
          adicionar(secondOperation);
        }}
      >
        Add completed operations
      </button>
      <button
        onClick={() => {
          pendingOperations.forEach(adicionar);
        }}
      >
        Add pending operations
      </button>
      <button
        onClick={() => {
          adicionar(firstOperation);
          adicionar(firstOperation);
        }}
      >
        Add duplicate operation
      </button>
      <button onClick={() => void atualizar("PROTO-001")}>Refresh first operation</button>
      <ul>
        {operacoes.map((operation) => (
          <li key={operation.protocolo}>
            {operation.protocolo} | {operation.resultado.status} | {operation.erro || "sem erro"}
          </li>
        ))}
      </ul>
    </>
  );
}

function renderHarness() {
  return render(
    <OperacoesProvider>
      <OperationsHarness />
    </OperacoesProvider>,
  );
}

describe("OperacoesProvider", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("adds operations once and updates only the operation matching the protocol", async () => {
    centralMock.consultar.mockResolvedValue({
      status: "REJEITADA",
      motivoRejeicao: "Convênio não elegível",
    });
    renderHarness();

    fireEvent.click(screen.getByRole("button", { name: "Add completed operations" }));
    fireEvent.click(screen.getByRole("button", { name: "Add duplicate operation" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(2);

    fireEvent.click(screen.getByRole("button", { name: "Refresh first operation" }));

    expect(await screen.findByText("PROTO-001 | REJEITADA | sem erro")).toBeInTheDocument();
    expect(screen.getByText("PROTO-002 | CONFIRMADA | sem erro")).toBeInTheDocument();
    expect(centralMock.consultar).toHaveBeenCalledWith("PROTO-001");
  });

  it("stores an Error message when an operation refresh fails", async () => {
    centralMock.consultar.mockRejectedValueOnce(new Error("Central indisponível"));
    renderHarness();

    fireEvent.click(screen.getByRole("button", { name: "Add pending operations" }));
    fireEvent.click(screen.getByRole("button", { name: "Refresh first operation" }));

    expect(
      await screen.findByText("PROTO-001 | PENDENTE | Central indisponível"),
    ).toBeInTheDocument();
  });

  it("uses a fallback message when a refresh rejects with a non-error value", async () => {
    centralMock.consultar.mockRejectedValueOnce("unexpected failure");
    renderHarness();

    fireEvent.click(screen.getByRole("button", { name: "Add pending operations" }));
    fireEvent.click(screen.getByRole("button", { name: "Refresh first operation" }));

    expect(
      await screen.findByText("PROTO-001 | PENDENTE | Falha na consulta."),
    ).toBeInTheDocument();
  });

  it("automatically refreshes pending operations after the shortest retry delay", async () => {
    vi.useFakeTimers();
    centralMock.consultar.mockResolvedValue({
      status: "CONFIRMADA",
      motivoRejeicao: null,
    });
    renderHarness();

    fireEvent.click(screen.getByRole("button", { name: "Add pending operations" }));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_999);
    });
    expect(centralMock.consultar).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });

    expect(centralMock.consultar).toHaveBeenCalledTimes(2);
    expect(centralMock.consultar).toHaveBeenCalledWith("PROTO-001");
    expect(centralMock.consultar).toHaveBeenCalledWith("PROTO-002");
    expect(screen.getByText("PROTO-001 | CONFIRMADA | sem erro")).toBeInTheDocument();
    expect(screen.getByText("PROTO-002 | CONFIRMADA | sem erro")).toBeInTheDocument();
  });
});
