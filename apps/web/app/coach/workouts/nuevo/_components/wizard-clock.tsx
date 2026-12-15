"use client";

import { INTERVAL_PRESETS, intervalMinutes } from "../_lib/wizard-title";
import type { IntervalPresetId } from "../_lib/wizard-title";

const ROUND_OPTIONS = [4, 6, 8, 10, 12];

export function WizardClock({
  presetId,
  rounds,
  onPreset,
  onRounds,
}: {
  presetId: IntervalPresetId;
  rounds: number;
  onPreset: (id: IntervalPresetId) => void;
  onRounds: (rounds: number) => void;
}) {
  const preset = INTERVAL_PRESETS.find((item) => item.id === presetId) ?? INTERVAL_PRESETS[0];
  const minutes = intervalMinutes(preset.work, preset.rest, rounds);

  return (
    <div className="wizard-body">
      <div>
        <h1 className="wizard-heading">¿Cómo es el reloj?</h1>
        <p className="wizard-sub">Trabajo y descanso. Después elegís uno o dos ejercicios.</p>
      </div>
      <div className="wizard-type-grid">
        {INTERVAL_PRESETS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`wizard-type-card${item.id === presetId ? " is-on" : ""}`}
            onClick={() => onPreset(item.id)}
          >
            <span className="wizard-type-name">{item.label}</span>
            <span className="wizard-type-desc">{item.hint} {item.work}s trabajo / {item.rest}s descanso.</span>
          </button>
        ))}
      </div>
      <div>
        <div className="wizard-clock-label">Rondas</div>
        <div className="wizard-clock-rounds">
          {ROUND_OPTIONS.map((n) => (
            <button
              key={n}
              type="button"
              className={`wizard-clock-round${n === rounds ? " is-on" : ""}`}
              onClick={() => onRounds(n)}
            >
              {n}
            </button>
          ))}
        </div>
        <p className="wizard-sub">El alumno ve {preset.work}/{preset.rest} · {rounds} rondas · ~{minutes} min.</p>
      </div>
    </div>
  );
}
