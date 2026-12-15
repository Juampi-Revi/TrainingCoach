"use client";

import { Icon } from "@/components/ui";

export function WizardType({
  onChooseStrength,
  onChooseIntervals,
}: {
  onChooseStrength: () => void;
  onChooseIntervals: () => void;
}) {
  return (
    <div className="wizard-body">
      <div>
        <h1 className="wizard-heading">¿Qué vas a crear?</h1>
        <p className="wizard-sub">Fuerza es series. Intervalos es un reloj de trabajo y descanso.</p>
      </div>
      <div className="wizard-type-grid">
        <button type="button" className="wizard-type-card is-on" onClick={onChooseStrength}>
          <Icon name="dumbbell" size={22} color="var(--lime)" />
          <span className="wizard-type-name">Fuerza</span>
          <span className="wizard-type-desc">Series, repeticiones y grupos musculares.</span>
        </button>
        <button type="button" className="wizard-type-card" onClick={onChooseIntervals}>
          <Icon name="timer" size={22} color="var(--lime)" />
          <span className="wizard-type-name">Intervalos</span>
          <span className="wizard-type-desc">20/10 o 30/30, rondas, uno o dos ejercicios.</span>
        </button>
        <div className="wizard-type-card is-soon">
          <Icon name="repeat" size={22} color="var(--text-mute)" />
          <span className="wizard-type-name">Cardio / running</span>
          <span className="wizard-type-desc">Duración y zona — más adelante.</span>
        </div>
      </div>
    </div>
  );
}
