import { ArrowLeft, ArrowRight, CalendarDays, CircleCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/features/portabilidade/components/status-badge";
import { data, dinheiro, elegivel, type Parcela } from "@/features/portabilidade/service";

type InstallmentStepProps = {
  beneficiary: string;
  installments: Parcela[];
  selectedIds: string[];
  total: number;
  onToggleInstallment: (id: string) => void;
  onToggleAll: (selected: boolean) => void;
  onBack: () => void;
  onContinue: () => void;
};

export function InstallmentStep({
  beneficiary,
  installments,
  selectedIds,
  total,
  onToggleInstallment,
  onToggleAll,
  onBack,
  onContinue,
}: InstallmentStepProps) {
  const eligibleCount = installments.filter(elegivel).length;
  const allEligibleSelected = selectedIds.length === eligibleCount && selectedIds.length > 0;

  return (
    <div className="flow-form">
      <div className="authorization-confirmed">
        <CircleCheck size={16} />
        Autorização registrada <span>{beneficiary}</span>
      </div>
      {installments.length === 0 ? (
        <div className="empty-state">
          <CalendarDays size={32} />
          <h3>Nenhuma parcela encontrada</h3>
          <p>Não há descontos na agenda de {beneficiary}.</p>
        </div>
      ) : (
        <>
          <div className="agenda-toolbar">
            <h3>
              Agenda de descontos <span>({installments.length})</span>
            </h3>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={allEligibleSelected}
                onChange={(event) => onToggleAll(event.target.checked)}
              />
              <span>Selecionar todas</span>
            </label>
          </div>
          <div className="agenda-table">
            <div className="agenda-table-head">
              <span>PARCELA / CONVÊNIO</span>
              <span>DATA DE DESCONTO</span>
              <span>VALOR</span>
              <span>STATUS</span>
            </div>
            {installments.map((installment) => {
              const isSelected = selectedIds.includes(installment.parcelaId);

              return (
                <label
                  className={`parcela-row ${isSelected ? "selected" : ""}`}
                  key={installment.parcelaId}
                >
                  <span className="parcela-id">
                    <input
                      type="checkbox"
                      aria-label={`Selecionar parcela ${installment.parcelaId}`}
                      checked={isSelected}
                      disabled={!elegivel(installment)}
                      onChange={() => onToggleInstallment(installment.parcelaId)}
                    />
                    <span>
                      <strong>{installment.parcelaId}</strong>
                      <small>{installment.convenioId}</small>
                    </span>
                  </span>
                  <span>{data(installment.dataDesconto)}</span>
                  <strong>{dinheiro(installment.valor)}</strong>
                  <StatusBadge status={installment.status} />
                </label>
              );
            })}
          </div>
          <div className="selection-total">
            <span>{selectedIds.length} parcela(s) selecionada(s)</span>
            <strong>{dinheiro(total)}</strong>
          </div>
        </>
      )}
      <div className="form-actions">
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft />
          Voltar
        </Button>
        <Button size="lg" disabled={!selectedIds.length} onClick={onContinue}>
          Continuar
          <ArrowRight />
        </Button>
      </div>
    </div>
  );
}
