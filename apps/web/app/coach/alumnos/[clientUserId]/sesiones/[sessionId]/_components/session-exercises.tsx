"use client";

import { Badge } from "@/components/ui";
import type { SessionDetail } from "@regen/types";
import { normalizeEnergyRating } from "../../../_components/_utils";
import { SessionExerciseCard } from "./session-exercise-card";

type Props = {
  session: SessionDetail & {
    totalVolumeKg?: number;
    previousTotalVolumeKg?: number | null;
  };
};

export function SessionExercises({ session }: Props) {
  const energy = normalizeEnergyRating(session.energyRating);
  const improved =
    typeof session.totalVolumeKg === "number" &&
    typeof session.previousTotalVolumeKg === "number" &&
    session.totalVolumeKg > session.previousTotalVolumeKg;

  return (
    <div className="session-main">
      <div className="session-badges">
        {session.status === "completed" && (
          <Badge tone="success" icon="check">Completa</Badge>
        )}
        {session.status === "partial" && (
          <Badge tone="warn" icon="alert">Parcial</Badge>
        )}
        {improved && (
          <Badge tone="limeSoft" icon="trendingUp">Más carga</Badge>
        )}
        {energy != null && <Badge tone="limeSoft">Energía {energy}/5</Badge>}
      </div>

      {session.sessionNotes && (
        <div className="session-note">
          <div className="session-note-kicker">Nota del alumno</div>
          <div className="session-note-body">{session.sessionNotes}</div>
        </div>
      )}

      <div className="session-ex-list">
        {session.exercises.map((ex, i) => (
          <SessionExerciseCard key={ex.id} ex={ex} index={i} />
        ))}
      </div>
    </div>
  );
}
