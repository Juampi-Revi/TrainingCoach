"use client";

import { DAY_SHORT } from "@/lib/constants";
import type { CellData, WeekMetaState } from "./types";

export function PlanWeekList({
  grid,
  weekMeta,
  activeWeek,
  onActiveWeekChange,
  onEmptyCellClick,
  onCellChangeWorkout,
  onCellClear,
  onCopyToNextWeek,
  copyingKey,
}: {
  grid: Array<Array<CellData | null>>;
  weekMeta: WeekMetaState;
  activeWeek: number;
  onActiveWeekChange: (weekIndex: number) => void;
  onEmptyCellClick: (weekIndex: number, dayIndex: number) => void;
  onCellChangeWorkout: (weekIndex: number, dayIndex: number) => void;
  onCellClear: (weekIndex: number, dayIndex: number) => void;
  onCopyToNextWeek: (weekIndex: number, dayIndex: number) => void;
  copyingKey: string | null;
}) {
  const lastWeek = grid.length - 1;
  const wi = Math.min(Math.max(activeWeek, 0), Math.max(0, lastWeek));
  const week = grid[wi] ?? [];
  const weekTitle = weekMeta[wi + 1]?.title;

  return (
    <div className="plan-week-list">
      <div className="plan-week-pills" role="tablist" aria-label="Semanas del plan">
        {grid.map((days, i) => {
          const filled = days.filter(Boolean).length;
          return (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === wi}
              className={`plan-week-pill${i === wi ? " is-on" : ""}`}
              onClick={() => onActiveWeekChange(i)}
            >
              S{i + 1}
              {filled > 0 ? <span className="plan-week-pill-count">{filled}</span> : null}
            </button>
          );
        })}
      </div>

      <section className="plan-week-card">
        <div className="plan-week-title">
          Semana {wi + 1}
          {weekTitle ? ` · ${weekTitle}` : ""}
        </div>
        <div className="plan-week-days">
          {week.map((cell, di) => {
            const label = DAY_SHORT[di] ?? `D${di + 1}`;
            return (
              <div key={`${wi}-${di}`} className={`plan-week-day${cell ? " is-on" : ""}`}>
                <button
                  type="button"
                  className="plan-week-day-main"
                  onClick={() => (cell ? onCellChangeWorkout(wi, di) : onEmptyCellClick(wi, di))}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    if (cell) onCellClear(wi, di);
                  }}
                >
                  <span className="plan-week-day-name">{label}</span>
                  <span className="plan-week-day-work">{cell ? cell.title : "Agregar"}</span>
                </button>
                {cell && wi < lastWeek && (
                  <button
                    type="button"
                    className="plan-week-copy"
                    title="Copia independiente para la semana siguiente"
                    disabled={copyingKey !== null}
                    onClick={() => onCopyToNextWeek(wi, di)}
                  >
                    {copyingKey === `${wi}-${di}` ? "…" : "Sem. +1"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
