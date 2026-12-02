import { Check, ChevronRight } from "lucide-react";

import { steps, type StepIndex } from "./steps";

export function StepIndicator({ currentStep }: { currentStep: StepIndex }) {
  return (
    <ol className="stepper" aria-label="Etapas da portabilidade">
      {steps.map((step, index) => (
        <li
          key={step.title}
          className={index === currentStep ? "current" : index < currentStep ? "completed" : ""}
          aria-current={index === currentStep ? "step" : undefined}
        >
          <span className="step-number">
            {index < currentStep ? <Check size={16} /> : index + 1}
          </span>
          <span>{step.title}</span>
          {index < steps.length - 1 && <ChevronRight size={15} className="step-chevron" />}
        </li>
      ))}
    </ol>
  );
}
