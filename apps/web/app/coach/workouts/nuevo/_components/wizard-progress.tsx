import { STEP_LABEL, stepsFor, type WizardKind, type WizardStep } from "../_lib/wizard-title";

export function WizardProgress({ step, kind }: { step: WizardStep; kind: WizardKind | null }) {
  const steps = stepsFor(kind);
  const current = Math.max(0, steps.indexOf(step));
  return (
    <div>
      <div className="wizard-progress" aria-hidden="true">
        {steps.map((id, index) => (
          <div
            key={id}
            className={`wizard-progress-step${index < current ? " is-done" : ""}${index === current ? " is-current" : ""}`}
          />
        ))}
      </div>
      <div className="wizard-progress-label" style={{ marginTop: 8 }}>
        Paso {current + 1} de {steps.length} · {STEP_LABEL[step]}
      </div>
    </div>
  );
}
