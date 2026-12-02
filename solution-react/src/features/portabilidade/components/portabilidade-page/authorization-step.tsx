import type { SubmitEvent } from "react";
import { ArrowRight, FileCheck2, Loader2, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";

type AuthorizationStepProps = {
  beneficiary: string;
  agreement: string;
  consent: boolean;
  busy: boolean;
  onBeneficiaryChange: (value: string) => void;
  onAgreementChange: (value: string) => void;
  onConsentChange: (value: boolean) => void;
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
};

export function AuthorizationStep({
  beneficiary,
  agreement,
  consent,
  busy,
  onBeneficiaryChange,
  onAgreementChange,
  onConsentChange,
  onSubmit,
}: AuthorizationStepProps) {
  return (
    <form onSubmit={onSubmit} className="flow-form">
      <div className="field-grid">
        <label className="field">
          ID do beneficiário <span>*</span>
          <input
            required
            maxLength={40}
            value={beneficiary}
            onChange={(event) => onBeneficiaryChange(event.target.value)}
            placeholder="Ex.: BEN001"
          />
          <small>Identificador cadastrado na Central.</small>
        </label>
        <label className="field">
          ID do convênio <span>*</span>
          <input
            required
            maxLength={40}
            value={agreement}
            onChange={(event) => onAgreementChange(event.target.value.toUpperCase())}
            placeholder="Ex.: CONV01"
          />
          <small>Convênio vinculado ao beneficiário.</small>
        </label>
      </div>
      <div className="consent-area">
        <div className="consent-heading">
          <FileCheck2 size={19} />
          <h3>Autorização do beneficiário</h3>
        </div>
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={consent}
            onChange={(event) => onConsentChange(event.target.checked)}
          />
          <span>
            Confirmo que o beneficiário autoriza a consulta de sua agenda de descontos e a
            solicitação de portabilidade das parcelas selecionadas.
          </span>
        </label>
        <p>O consentimento é necessário para continuar.</p>
      </div>
      <div className="form-actions">
        <span className="secure-note">
          <ShieldCheck size={14} />
          Consentimento registrado nesta sessão
        </span>
        <Button type="submit" size="lg" disabled={!consent || busy}>
          {busy ? <Loader2 className="spin" /> : null}Autorizar e consultar
          <ArrowRight />
        </Button>
      </div>
    </form>
  );
}
