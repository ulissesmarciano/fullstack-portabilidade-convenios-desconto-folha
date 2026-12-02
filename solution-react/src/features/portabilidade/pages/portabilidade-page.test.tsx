import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const centralMock = vi.hoisted(() => ({
  autorizar: vi.fn(),
  agenda: vi.fn(),
  criar: vi.fn(),
  consultar: vi.fn(),
}));

vi.mock("@/features/portabilidade/service", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/portabilidade/service")>()),
  central: centralMock,
}));

import { OperacoesProvider } from "@/features/portabilidade/context";
import { PortabilidadePage } from "@/features/portabilidade/pages/portabilidade-page";
import { central, type Parcela } from "@/features/portabilidade/service";

const agenda: Parcela[] = [
  {
    parcelaId: "P001",
    convenioId: "CONV02",
    valor: 150,
    dataDesconto: "2026-01-10",
    status: "ABERTA",
  },
  {
    parcelaId: "P002",
    convenioId: "CONV02",
    valor: 200,
    dataDesconto: "2026-02-10",
    status: "PORTADA",
  },
];

function renderPage() {
  return render(
    <OperacoesProvider>
      <PortabilidadePage />
    </OperacoesProvider>,
  );
}

async function openDestinationStep() {
  renderPage();

  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(screen.getByRole("button", { name: /Autorizar e consultar/ }));
  await screen.findByRole("heading", { name: "Parcelas" });

  const toggleAll = screen.getByRole("checkbox", { name: "Selecionar todas" });
  fireEvent.click(toggleAll);
  fireEvent.click(toggleAll);
  fireEvent.click(screen.getByRole("checkbox", { name: "Selecionar parcela P001" }));
  fireEvent.click(screen.getByRole("button", { name: "Continuar" }));

  await screen.findByLabelText(/Banco/);
}

function fillDestinationAccount() {
  fireEvent.change(screen.getByLabelText(/Banco/), { target: { value: "001" } });
  fireEvent.change(screen.getByLabelText(/Agência/), { target: { value: "0001" } });
  fireEvent.change(screen.getByLabelText(/Conta com dígito/), {
    target: { value: "12345-6" },
  });
}

describe("PortabilidadePage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(central.autorizar).mockResolvedValue({ autorizacaoId: "AUTH-001" });
    vi.mocked(central.agenda).mockResolvedValue(agenda);
    vi.mocked(central.criar).mockResolvedValue({ protocolo: "PROTO-001" });
    vi.mocked(central.consultar).mockResolvedValue({ status: "PENDENTE", retryAfter: 2 });
    vi.stubGlobal("crypto", {
      randomUUID: () => "00000000-0000-4000-8000-000000000001",
    } satisfies Pick<Crypto, "randomUUID">);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends the expected data to the Central service throughout the flow", async () => {
    renderPage();

    const beneficiary = screen.getByPlaceholderText("Ex.: BEN001");
    fireEvent.change(beneficiary, {
      target: { value: "BEN002" },
    });
    fireEvent.change(screen.getByPlaceholderText("Ex.: CONV01"), {
      target: { value: "CONV02" },
    });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: /Autorizar e consultar/ }));

    await screen.findByRole("heading", { name: "Parcelas" });
    expect(central.autorizar).toHaveBeenCalledWith("BEN002", "CONV02");
    expect(central.agenda).toHaveBeenCalledWith("BEN002");

    fireEvent.click(screen.getByRole("checkbox", { name: "Selecionar parcela P001" }));
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));

    fillDestinationAccount();
    fireEvent.click(screen.getByRole("button", { name: /Solicitar portabilidade/ }));

    await screen.findByRole("heading", { name: "Solicitação em processamento" });
    await waitFor(() => {
      expect(central.criar).toHaveBeenCalledWith({
        beneficiarioId: "BEN002",
        parcelaIds: ["P001"],
        contaDestino: {
          banco: "001",
          agencia: "0001",
          conta: "12345-6",
          tipo: "CORRENTE",
        },
        chaveIdempotencia: "00000000-0000-4000-8000-000000000001",
      });
    });

    fireEvent.click(screen.getByRole("button", { name: "Nova portabilidade" }));
    expect(await screen.findByRole("heading", { name: "Autorização" })).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Ex.: BEN001")).toHaveValue("BEN002");
    expect(screen.getByRole("checkbox")).not.toBeChecked();
  });

  it("shows the BFF error and stays on authorization when the request fails", async () => {
    vi.mocked(central.autorizar).mockRejectedValueOnce(new Error("BFF indisponível"));

    renderPage();
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: /Autorizar e consultar/ }));

    expect(await screen.findByRole("alert")).toHaveTextContent("BFF indisponível");
    expect(screen.getByRole("heading", { name: "Autorização" })).toBeInTheDocument();
    expect(central.agenda).not.toHaveBeenCalled();
  });

  it("shows a creation error and clears it when returning through the previous steps", async () => {
    vi.mocked(central.criar).mockRejectedValueOnce(new Error("Falha na solicitação"));
    await openDestinationStep();
    fillDestinationAccount();
    fireEvent.click(screen.getByRole("button", { name: /Solicitar portabilidade/ }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Falha na solicitação");

    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    expect(await screen.findByRole("heading", { name: "Parcelas" })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Falha na solicitação");

    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    expect(await screen.findByRole("heading", { name: "Autorização" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows a fallback message when creation rejects with a non-error value", async () => {
    vi.mocked(central.criar).mockRejectedValueOnce("unexpected failure");
    await openDestinationStep();
    fillDestinationAccount();
    fireEvent.click(screen.getByRole("button", { name: /Solicitar portabilidade/ }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível solicitar a portabilidade.",
    );
  });
});
