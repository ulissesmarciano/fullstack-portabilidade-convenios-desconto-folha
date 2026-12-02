import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { Destino } from "@/features/portabilidade/service";

import { DestinationAccountStep } from "./destination-account-step";

const account: Destino = {
  banco: "001",
  agencia: "0001",
  conta: "12345-6",
  tipo: "CORRENTE",
};

describe("DestinationAccountStep", () => {
  it("forwards changes to each destination account field", () => {
    const onAccountChange = vi.fn();

    render(
      <DestinationAccountStep
        beneficiary="BEN001"
        account={account}
        selectedCount={1}
        total={150}
        busy={false}
        onAccountChange={onAccountChange}
        onBack={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText(/Banco/), { target: { value: "237" } });
    fireEvent.change(screen.getByLabelText(/Tipo de conta/), {
      target: { value: "POUPANCA" },
    });
    fireEvent.change(screen.getByLabelText(/Tipo de conta/), {
      target: { value: "CORRENTE" },
    });
    fireEvent.change(screen.getByLabelText(/Agência/), { target: { value: "1234" } });
    fireEvent.change(screen.getByLabelText(/Conta com dígito/), {
      target: { value: "98765-X" },
    });

    expect(onAccountChange).toHaveBeenNthCalledWith(1, {
      ...account,
      banco: "237",
    });
    expect(onAccountChange).toHaveBeenNthCalledWith(2, {
      ...account,
      tipo: "POUPANCA",
    });
    expect(onAccountChange).toHaveBeenNthCalledWith(3, account);
    expect(onAccountChange).toHaveBeenNthCalledWith(4, {
      ...account,
      agencia: "1234",
    });
    expect(onAccountChange).toHaveBeenNthCalledWith(5, {
      ...account,
      conta: "98765-X",
    });
  });

  it("invokes back and submit handlers", () => {
    const onBack = vi.fn();
    const onSubmit = vi.fn();

    render(
      <DestinationAccountStep
        beneficiary="BEN001"
        account={account}
        selectedCount={1}
        total={150}
        busy={false}
        onAccountChange={vi.fn()}
        onBack={onBack}
        onSubmit={onSubmit}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    fireEvent.submit(
      screen.getByRole("button", { name: /Solicitar portabilidade/ }).closest("form")!,
    );

    expect(onBack).toHaveBeenCalledOnce();
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it("shows the review summary and disables actions while busy", () => {
    render(
      <DestinationAccountStep
        beneficiary="BEN001"
        account={account}
        selectedCount={1}
        total={150}
        busy
        onAccountChange={vi.fn()}
        onBack={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    expect(screen.getByText("BEN001 · 1 parcela(s)")).toBeInTheDocument();
    expect(screen.getByText(/150,00/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Voltar" })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Solicitar portabilidade/ })).toBeDisabled();
  });
});
