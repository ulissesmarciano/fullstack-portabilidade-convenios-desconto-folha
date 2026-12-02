import { fireEvent, render, screen } from "@testing-library/react";
import { useEffect, useRef, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const centralMock = vi.hoisted(() => ({
  autorizar: vi.fn(),
  agenda: vi.fn(),
  criar: vi.fn(),
  consultar: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));

vi.mock("@/features/portabilidade/service", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/portabilidade/service")>()),
  central: centralMock,
}));

import { OperacoesProvider, useOperacoes, type Operacao } from "@/features/portabilidade/context";
import { OperacoesPage } from "@/features/portabilidade/pages/operacoes-page";

const operation: Operacao = {
  protocolo: "PROTO-001",
  beneficiarioId: "BEN001",
  valor: 150,
  quantidade: 1,
  criadaEm: "2026-01-10T12:00:00.000Z",
  resultado: { status: "CONFIRMADA", motivoRejeicao: null },
};

function SeededOperacoesPage({ initialOperation }: { initialOperation: Operacao }) {
  const { adicionar } = useOperacoes();
  const seeded = useRef(false);

  useEffect(() => {
    if (seeded.current) return;
    seeded.current = true;
    adicionar(initialOperation);
  }, [adicionar, initialOperation]);

  return <OperacoesPage />;
}

function renderPage(initialOperation?: Operacao) {
  return render(
    <OperacoesProvider>
      {initialOperation ? (
        <SeededOperacoesPage initialOperation={initialOperation} />
      ) : (
        <OperacoesPage />
      )}
    </OperacoesProvider>,
  );
}

describe("OperacoesPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    centralMock.consultar.mockResolvedValue({ status: "PENDENTE", retryAfter: 2 });
  });

  it("shows the empty state when there are no operations in the session", () => {
    renderPage();

    expect(screen.getByText("0 registro(s)")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Nenhuma operação registrada" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Iniciar portabilidade" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("trims a protocol query and displays the returned rejection status", async () => {
    centralMock.consultar.mockResolvedValueOnce({
      status: "REJEITADA",
      motivoRejeicao: "Convênio não elegível",
    });
    renderPage();

    fireEvent.change(screen.getByLabelText("Consultar protocolo"), {
      target: { value: "  PROTO-EXTERNO  " },
    });
    fireEvent.submit(screen.getByLabelText("Consultar protocolo").closest("form")!);

    expect(await screen.findByText("Convênio não elegível")).toBeInTheDocument();
    expect(screen.getByText("Rejeitada")).toBeInTheDocument();
    expect(centralMock.consultar).toHaveBeenCalledWith("PROTO-EXTERNO");
  });

  it("shows an integration error result", async () => {
    centralMock.consultar.mockResolvedValueOnce({
      status: "ERRO",
      motivoRejeicao: "Protocolo não encontrado na Central",
    });
    renderPage();

    fireEvent.change(screen.getByLabelText("Consultar protocolo"), {
      target: { value: "PROTO-SUMIU" },
    });
    fireEvent.submit(screen.getByLabelText("Consultar protocolo").closest("form")!);

    expect(await screen.findByText("Protocolo não encontrado na Central")).toBeInTheDocument();
    expect(screen.getByText("Erro")).toBeInTheDocument();
  });

  it("opens the details when the queried protocol is already in the session", async () => {
    renderPage(operation);

    fireEvent.click(screen.getByRole("button", { name: /PROTO-001/ }));
    expect(
      await screen.findByRole("heading", { name: "Portabilidade confirmada" }),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Consultar protocolo"), {
      target: { value: " PROTO-001 " },
    });
    fireEvent.submit(screen.getByLabelText("Consultar protocolo").closest("form")!);

    expect(
      await screen.findByRole("heading", { name: "Portabilidade confirmada" }),
    ).toBeInTheDocument();
    expect(screen.getByText("A operação foi concluída com sucesso.")).toBeInTheDocument();
    expect(centralMock.consultar).toHaveBeenCalledWith("PROTO-001");
  });

  it("shows a pending result without a rejection reason", async () => {
    centralMock.consultar.mockResolvedValueOnce({ status: "PENDENTE", retryAfter: 2 });
    renderPage();

    fireEvent.change(screen.getByLabelText("Consultar protocolo"), {
      target: { value: "PROTO-PENDENTE" },
    });
    fireEvent.submit(screen.getByLabelText("Consultar protocolo").closest("form")!);

    expect(await screen.findByText("Pendente")).toBeInTheDocument();
  });

  it("displays the service error when the protocol lookup fails", async () => {
    centralMock.consultar.mockRejectedValueOnce(new Error("Central indisponível"));
    renderPage();

    fireEvent.change(screen.getByLabelText("Consultar protocolo"), {
      target: { value: "PROTO-ERRO" },
    });
    fireEvent.submit(screen.getByLabelText("Consultar protocolo").closest("form")!);

    expect(await screen.findByRole("alert")).toHaveTextContent("Central indisponível");
  });

  it("shows a fallback message when the service rejects with a non-error value", async () => {
    centralMock.consultar.mockRejectedValueOnce("unexpected failure");
    renderPage();

    fireEvent.change(screen.getByLabelText("Consultar protocolo"), {
      target: { value: "PROTO-ERRO" },
    });
    fireEvent.submit(screen.getByLabelText("Consultar protocolo").closest("form")!);

    expect(await screen.findByRole("alert")).toHaveTextContent("Falha na consulta.");
  });
});
