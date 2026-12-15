"use client";

import { MUSCLE_LABEL } from "@/lib/constants";

const MUSCLE_KEYS = Object.keys(MUSCLE_LABEL);

export function WizardMuscles({
  selected,
  onToggle,
}: {
  selected: string[];
  onToggle: (key: string) => void;
}) {
  return (
    <div className="wizard-body">
      <div>
        <h1 className="wizard-heading">¿Qué grupos vas a trabajar?</h1>
        <p className="wizard-sub">Tocá uno o varios. Con eso filtramos los ejercicios.</p>
      </div>
      <div className="wizard-muscle-grid">
        {MUSCLE_KEYS.map((key) => {
          const on = selected.includes(key);
          return (
            <button
              key={key}
              type="button"
              className={`wizard-muscle${on ? " is-on" : ""}`}
              aria-pressed={on}
              onClick={() => onToggle(key)}
            >
              {MUSCLE_LABEL[key]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
