"use client";

import { useState } from "react";
import Image from "next/image";
import { Icon } from "@/components/ui";
import type { SessionExercise, WorkoutSet } from "@regen/types";

function targetLine(ex: SessionExercise): string | null {
  if (!ex.target) return null;
  const parts = [
    ex.target.sets && ex.target.reps ? `${ex.target.sets} × ${ex.target.reps}` : null,
    ex.target.intensityTarget
      ? `${(ex.target.intensityType ?? "").toUpperCase()} ${ex.target.intensityTarget}`.trim()
      : null,
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : null;
}

function setLoad(s: WorkoutSet): string {
  if (s.durationSeconds && s.durationSeconds > 0) {
    return s.durationSeconds >= 60
      ? `${Math.round(s.durationSeconds / 60)} min`
      : `${s.durationSeconds}s`;
  }
  const reps = s.reps ?? "—";
  if (s.weight) return `${reps} × ${s.weight} kg`;
  return `${reps} reps`;
}

function setEffort(s: WorkoutSet): string | null {
  if (s.rpe) return `RPE ${s.rpe}`;
  if (s.rir) return `RIR ${s.rir}`;
  return null;
}

function sameLoad(sets: WorkoutSet[]): boolean {
  if (sets.length < 2) return true;
  const first = `${setLoad(sets[0]!)}|${setEffort(sets[0]!)}`;
  return sets.every((s) => `${setLoad(s)}|${setEffort(s)}` === first);
}

export function SessionExerciseCard({
  ex,
  index,
}: {
  ex: SessionExercise;
  index: number;
}) {
  const [thumbFailed, setThumbFailed] = useState(false);
  const empty = ex.sets.length === 0;
  const target = targetLine(ex);
  const uniform = !empty && sameLoad(ex.sets);
  const first = ex.sets[0];

  return (
    <article className={`session-ex${empty ? " is-empty" : ""}`}>
      <div className="session-ex-head">
        <div className="session-ex-num ta-mono">{String(index + 1).padStart(2, "0")}</div>
        {ex.exercise.thumbnailUrl && !thumbFailed ? (
          <div className="session-ex-thumb">
            <Image
              unoptimized
              src={ex.exercise.thumbnailUrl}
              alt=""
              width={40}
              height={40}
              onError={() => setThumbFailed(true)}
            />
          </div>
        ) : (
          <div className="session-ex-thumb" aria-hidden>
            <Icon name="dumbbell" size={16} color="var(--text-mute)" />
          </div>
        )}
        <div className="session-ex-copy">
          <div className="session-ex-name">{ex.exercise.name}</div>
          <div className="session-ex-meta">
            {empty
              ? "Sin series"
              : uniform && first
                ? `${ex.sets.length} series · ${setLoad(first)}`
                : (target ?? `${ex.sets.length} series`)}
          </div>
        </div>
      </div>

      {!empty && !uniform && (
        <div className="session-sets">
          {ex.sets.map((s, si) => {
            const effort = setEffort(s);
            const hot = Number(s.rpe ?? 0) > 8.5;
            return (
              <div key={s.id} className="session-set">
                <span className="session-set-n ta-mono">{si + 1}</span>
                <span className="session-set-load ta-mono">{setLoad(s)}</span>
                {effort ? (
                  <span className={`session-set-effort ta-mono${hot ? " is-hot" : ""}`}>{effort}</span>
                ) : (
                  <span />
                )}
              </div>
            );
          })}
        </div>
      )}
    </article>
  );
}
