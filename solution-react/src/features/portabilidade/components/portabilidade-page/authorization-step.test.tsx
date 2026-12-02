import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AuthorizationStep } from "./authorization-step";

describe("AuthorizationStep", () => {
  it("keeps submission disabled until consent is given", () => {
    render(
      <AuthorizationStep
        beneficiary="BEN001"
        agreement="CONV01"
        consent={false}
        busy={false}
        onBeneficiaryChange={vi.fn()}
        onAgreementChange={vi.fn()}
        onConsentChange={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: /Autorizar e consultar/ })).toBeDisabled();
  });

  it("uppercases the agreement ID before notifying its owner", () => {
    const onAgreementChange = vi.fn();

    render(
      <AuthorizationStep
        beneficiary="BEN001"
        agreement="CONV01"
        consent
        busy={false}
        onBeneficiaryChange={vi.fn()}
        onAgreementChange={onAgreementChange}
        onConsentChange={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByPlaceholderText("Ex.: CONV01"), {
      target: { value: "conv02" },
    });

    expect(onAgreementChange).toHaveBeenCalledWith("CONV02");
  });
});
