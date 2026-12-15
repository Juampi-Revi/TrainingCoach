"use client";

import { Icon } from "@/components/ui";
import { ExerciseThumbnail } from "@/components/shared/exercise-thumbnail";
import type { PickedExercise } from "../_lib/wizard-types";

function toPositiveInt(raw: string, fallback: number): number {
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export function WizardSets({
  title,
  suggested,
  onTitle,
  exercises,
  onChange,
  onRemove,
}: {
  title: string;
  suggested: string;
  onTitle: (next: string) => void;
  exercises: PickedExercise[];
  onChange: (id: string, patch: Partial<PickedExercise>) => void;
  onRemove: (id: string) => void;
}) {
  return (
    <div className="wizard-body">
      <div>
        <h1 className="wizard-heading">Series y reps</h1>
        <p className="wizard-sub">Ya vienen en 3×10 con 90s. Cambiá lo que haga falta y listo.</p>
      </div>
      <label className="wizard-title-field">
        <span>Nombre</span>
        <input
          value={title}
          placeholder={suggested}
          onChange={(e) => onTitle(e.target.value)}
        />
      </label>
      <div className="wizard-ex-list">
        {exercises.map((exercise) => (
          <div key={exercise.id} className="wizard-set-row">
            <ExerciseThumbnail exercise={exercise} size={40} />
            <div className="wizard-ex-copy">
              <div className="wizard-ex-name">{exercise.name}</div>
              <div className="wizard-set-grid" style={{ width: "100%", marginTop: 8 }}>
                <label>
                  Series
                  <input
                    inputMode="numeric"
                    value={String(exercise.targetSets)}
                    onChange={(e) => onChange(exercise.id, { targetSets: toPositiveInt(e.target.value, 1) })}
                  />
                </label>
                <label>
                  Reps
                  <input
                    inputMode="numeric"
                    value={exercise.targetReps}
                    onChange={(e) => onChange(exercise.id, { targetReps: e.target.value })}
                  />
                </label>
                <label>
                  Descanso
                  <input
                    inputMode="numeric"
                    value={String(exercise.restSeconds)}
                    onChange={(e) => onChange(exercise.id, { restSeconds: toPositiveInt(e.target.value, 0) })}
                  />
                </label>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onRemove(exercise.id)}
              aria-label={`Sacar ${exercise.name}`}
              style={{ background: "none", border: "none", padding: 4, cursor: "pointer" }}
            >
              <Icon name="x" size={14} color="var(--text-mute)" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
