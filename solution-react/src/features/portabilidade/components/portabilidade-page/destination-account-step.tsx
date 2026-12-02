import type { SubmitEvent } from "react";
import { ArrowLeft, ArrowLeftRight, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { dinheiro, type Destino } from "@/features/portabilidade/service";

type DestinationAccountStepProps = {
  beneficiary: string;
  account: Destino;
  selectedCount: number;
  total: number;
  busy: boolean;
  onAccountChange: (account: Destino) => void;
  onBack: () => void;
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
};

export function DestinationAccountStep({
  beneficiary,
  account,
  selectedCount,
  total,
  busy,
  onAccountChange,
  onBack,
  onSubmit,
}: DestinationAccountStepProps) {
  return (
    <form className="flow-form" onSubmit={onSubmit}>
      <div className="field-grid">
        <label className="field">
          Banco <span>*</span>
          <input
            required
            inputMode="numeric"
            pattern="[0-9]{3}"
            maxLength={3}
            value={account.banco}
            placeholder="Código de 3 dígitos"
            onChange={(event) => onAccountChange({ ...account, banco: event.target.value })}
          />
        </label>
        <label className="field">
          Tipo de conta <span>*</span>
          <select
            value={account.tipo}
            onChange={(event) =>
              onAccountChange({
                ...account,
                tipo: event.target.value === "POUPANCA" ? "POUPANCA" : "CORRENTE",
              })
            }
          >
            <option value="CORRENTE">Conta corrente</option>
            <option value="POUPANCA">Conta poupança</option>
          </select>
        </label>
        <label className="field">
          Agência <span>*</span>
          <input
            required
            inputMode="numeric"
            pattern="[0-9]{1,5}(-[0-9Xx])?"
            maxLength={7}
            placeholder="0001"
            value={account.agencia}
            onChange={(event) => onAccountChange({ ...account, agencia: event.target.value })}
          />
        </label>
        <label className="field">
          Conta com dígito <span>*</span>
          <input
            required
            inputMode="text"
            pattern="[0-9]{1,12}-[0-9Xx]"
            maxLength={14}
            placeholder="12345-6"
            value={account.conta}
            onChange={(event) => onAccountChange({ ...account, conta: event.target.value })}
          />
          <small>Informe o dígito após o hífen.</small>
        </label>
      </div>
      <div className="review-summary">
        <span>
          {beneficiary} · {selectedCount} parcela(s)
        </span>
        <strong>{dinheiro(total)}</strong>
      </div>
      <div className="form-actions">
        <Button type="button" variant="ghost" disabled={busy} onClick={onBack}>
          <ArrowLeft />
          Voltar
        </Button>
        <Button type="submit" size="lg" disabled={busy}>
          {busy ? <Loader2 className="spin" /> : <ArrowLeftRight />}
          Solicitar portabilidade
        </Button>
      </div>
    </form>
  );
}
