"use client";

import { Icon } from "@/components/ui";
import type { ExtraBlockKind, PickedExercise } from "../_lib/wizard-types";

function ExtraCard({
  title,
  body,
  count,
  onClick,
}: {
  title: string;
  body: string;
  count: number;
  onClick: () => void;
}) {
  return (
    <button type="button" className="wizard-type-card" onClick={onClick}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
        <span className="wizard-type-name">{title}</span>
        {count > 0 ? (
          <span className="wizard-ex-meta">{count}</span>
        ) : (
          <Icon name="plus" size={16} color="var(--text-mute)" />
        )}
      </div>
      <span className="wizard-type-desc">{count > 0 ? body : "Opcional · un tap para agregar"}</span>
    </button>
  );
}

function namesOf(list: PickedExercise[]): string {
  if (list.length === 0) return "";
  return list.map((item) => item.name).slice(0, 3).join(" · ") + (list.length > 3 ? ` +${list.length - 3}` : "");
}

export function WizardExtras({
  warmup,
  cooldown,
  onEdit,
}: {
  warmup: PickedExercise[];
  cooldown: PickedExercise[];
  onEdit: (kind: ExtraBlockKind) => void;
}) {
  return (
    <div className="wizard-body">
      <div>
        <h1 className="wizard-heading">¿Sumás calentamiento o estiramiento?</h1>
        <p className="wizard-sub">El bloque de fuerza ya está. Esto es opcional y se hace igual de rápido.</p>
      </div>
      <div className="wizard-type-grid">
        <ExtraCard
          title="Calentamiento"
          body={namesOf(warmup)}
          count={warmup.length}
          onClick={() => onEdit("warmup")}
        />
        <ExtraCard
          title="Estiramiento"
          body={namesOf(cooldown)}
          count={cooldown.length}
          onClick={() => onEdit("cooldown")}
        />
      </div>
    </div>
  );
}
