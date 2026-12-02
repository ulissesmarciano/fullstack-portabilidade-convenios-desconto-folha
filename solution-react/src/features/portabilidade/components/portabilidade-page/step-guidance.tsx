import { ArrowLeftRight, Check, ShieldCheck } from "lucide-react";

import { steps, type StepIndex } from "./steps";

export function StepGuidance({ step }: { step: StepIndex }) {
  const currentStep = steps[step];

  return (
    <aside className="flow-aside" aria-label="Orientações da etapa">
      <div className="aside-heading">
        <ShieldCheck size={20} />
        <h3>{currentStep.asideTitle}</h3>
      </div>
      <p>{currentStep.asideDescription}</p>
      <div className="aside-divider" />
      <h4>Nesta solicitação</h4>
      <ul className="check-list">
        <li>
          <Check size={15} />
          Consentimento do beneficiário
        </li>
        <li>
          <Check size={15} />
          Seleção das parcelas abertas
        </li>
        <li>
          <Check size={15} />
          Acompanhamento da operação
        </li>
      </ul>
      <div className="aside-bottom">
        <span className="mini-symbol">
          <ArrowLeftRight size={19} />
        </span>
        <span>
          Mais clareza.
          <br />
          <strong>Em cada etapa.</strong>
        </span>
      </div>
    </aside>
  );
}
