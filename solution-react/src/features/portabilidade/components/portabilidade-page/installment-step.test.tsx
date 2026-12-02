import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { Parcela } from "@/features/portabilidade/service";

import { InstallmentStep } from "./installment-step";

const installments: Parcela[] = [
  {
    parcelaId: "P001",
    convenioId: "CONV01",
    valor: 150,
    dataDesconto: "2026-01-10",
    status: "ABERTA",
  },
  {
    parcelaId: "P002",
    convenioId: "CONV01",
    valor: 200,
    dataDesconto: "2026-02-10",
    status: "PORTADA",
  },
];

describe("InstallmentStep", () => {
  it("allows selecting open installments and prevents selecting ported ones", () => {
    const onToggleInstallment = vi.fn();
    const onToggleAll = vi.fn();

    render(
      <InstallmentStep
        beneficiary="BEN001"
        installments={installments}
        selectedIds={[]}
        total={0}
        onToggleInstallment={onToggleInstallment}
        onToggleAll={onToggleAll}
        onBack={vi.fn()}
        onContinue={vi.fn()}
      />,
    );

    const openInstallment = screen.getByRole("checkbox", { name: "Selecionar parcela P001" });
    const portedInstallment = screen.getByRole("checkbox", { name: "Selecionar parcela P002" });

    expect(portedInstallment).toBeDisabled();
    fireEvent.click(openInstallment);
    fireEvent.click(screen.getByRole("checkbox", { name: "Selecionar todas" }));

    expect(onToggleInstallment).toHaveBeenCalledWith("P001");
    expect(onToggleAll).toHaveBeenCalledWith(true);
    expect(screen.getByRole("button", { name: "Continuar" })).toBeDisabled();
  });

  it("shows an empty state when the agenda has no installments", () => {
    render(
      <InstallmentStep
        beneficiary="BEN001"
        installments={[]}
        selectedIds={[]}
        total={0}
        onToggleInstallment={vi.fn()}
        onToggleAll={vi.fn()}
        onBack={vi.fn()}
        onContinue={vi.fn()}
      />,
    );

    expect(screen.getByRole("heading", { name: "Nenhuma parcela encontrada" })).toBeInTheDocument();
  });
});
