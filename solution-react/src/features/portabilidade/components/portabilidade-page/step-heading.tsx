import { steps, type StepIndex } from "./steps";

export function StepHeading({ step }: { step: StepIndex }) {
  const currentStep = steps[step];
  const Icon = currentStep.icon;

  return (
    <header className="panel-title">
      <span className="panel-icon">
        <Icon />
      </span>
      <div>
        <h2 id="current-step-heading">{currentStep.title}</h2>
        <p>{currentStep.description}</p>
      </div>
    </header>
  );
}
