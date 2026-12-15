"use client";

import { Icon, StateBlock } from "@/components/ui";
import { ExerciseThumbnail } from "@/components/shared/exercise-thumbnail";
import { MUSCLE_LABEL } from "@/lib/constants";
import type { CatalogExercise } from "../_lib/wizard-types";

export function WizardExercises({
  items,
  loading,
  error,
  search,
  onSearch,
  selectedIds,
  onToggle,
  heading = "Elegí los ejercicios",
  sub = "Un tap agrega. Otro tap saca. Ya vienen filtrados por los músculos que marcaste.",
  emptyTitle = "Nada para esos músculos",
  emptyBody = "Probá otro grupo o buscá por nombre.",
}: {
  items: CatalogExercise[];
  loading: boolean;
  error: string | null;
  search: string;
  onSearch: (next: string) => void;
  selectedIds: Set<string>;
  onToggle: (exercise: CatalogExercise) => void;
  heading?: string;
  sub?: string;
  emptyTitle?: string;
  emptyBody?: string;
}) {
  return (
    <div className="wizard-body">
      <div>
        <h1 className="wizard-heading">{heading}</h1>
        <p className="wizard-sub">{sub}</p>
      </div>
      <label className="wizard-search">
        <Icon name="search" size={16} color="var(--text-mute)" />
        <input
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="Buscar…"
          autoCapitalize="none"
        />
      </label>
      {error && <StateBlock kind="error" title="No se pudo cargar" body={error} />}
      {loading && items.length === 0 && <StateBlock kind="loading" title="Buscando ejercicios…" />}
      {!loading && items.length === 0 && !error && (
        <StateBlock kind="empty" title={emptyTitle} body={emptyBody} />
      )}
      <div className="wizard-ex-list">
        {items.map((exercise) => {
          const on = selectedIds.has(exercise.id);
          const muscle = exercise.primaryMuscle ? MUSCLE_LABEL[exercise.primaryMuscle] ?? exercise.primaryMuscle : null;
          return (
            <button
              key={exercise.id}
              type="button"
              className={`wizard-ex-row${on ? " is-on" : ""}`}
              aria-pressed={on}
              onClick={() => onToggle(exercise)}
            >
              <ExerciseThumbnail exercise={exercise} size={44} />
              <div className="wizard-ex-copy">
                <div className="wizard-ex-name">{exercise.name}</div>
                <div className="wizard-ex-meta">
                  {[muscle, exercise.equipment, exercise.isFavorite ? "Favorito" : null].filter(Boolean).join(" · ")}
                </div>
              </div>
              <span className="wizard-check">{on ? <Icon name="check" size={12} color="var(--text-on-accent)" /> : null}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
