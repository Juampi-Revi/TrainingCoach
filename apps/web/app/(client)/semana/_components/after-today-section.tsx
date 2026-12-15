"use client";

import { useState } from "react";
import { Icon } from "@/components/ui";
import { WeekWorkoutCard } from "./week-workout-card";
import type { ClientWeekResponse } from "@regen/types";

export function AfterTodaySection({
  completed,
  workoutHref,
}: {
  completed: ClientWeekResponse["workouts"];
  workoutHref: (w: ClientWeekResponse["workouts"][number]) => string;
}) {
  const [open, setOpen] = useState(false);
  if (completed.length === 0) return null;

  return (
    <div style={{ marginTop: 16 }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          width: "100%",
          padding: "10px 14px",
          background: "var(--bg-1)",
          border: "1px solid var(--line)",
          borderRadius: 12,
          cursor: "pointer",
          color: "var(--text)",
          fontSize: 13,
          fontWeight: 600,
        }}
      >
        <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Icon name="check" size={15} color="var(--success)" />
          Hechas
          <span style={{ fontSize: 11, color: "var(--text-mute)", fontWeight: 500 }}>
            ({completed.length})
          </span>
        </span>
        <Icon name={open ? "chevUp" : "chevD"} size={16} color="var(--text-mute)" />
      </button>

      {open && (
        <div style={{ marginTop: 8 }}>
          {completed.map((w) => (
            <WeekWorkoutCard
              key={w.pwwId}
              href={workoutHref(w)}
              title={w.title}
              description={w.description}
              tags={w.tags}
              exerciseCount={w.exerciseCount}
              progressionNote={w.progressionNote}
              variant="completed"
              badge={{ text: "Lista", tone: "success" }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
