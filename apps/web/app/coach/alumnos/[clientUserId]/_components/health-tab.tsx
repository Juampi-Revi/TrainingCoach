"use client";

import { useMemo, useState } from "react";
import { StateBlock } from "@/components/ui";
import type { HealthData, HealthEntry } from "./_types";
import { fmtSleep } from "./_utils";

const WEEKDAY = ["D", "L", "M", "X", "J", "V", "S"] as const;

function toDayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function todayKey(): string {
  return toDayKey(new Date());
}

function lastDays(count: number): string[] {
  const now = new Date();
  const days: string[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    days.push(toDayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)));
  }
  return days;
}

function fmtDay(day: string): string {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date)
    .toLocaleDateString("es-AR", { day: "numeric", month: "short" })
    .replace(/\.$/, "");
}

function fmtSteps(value: number | null): string {
  if (value == null) return "—";
  return value.toLocaleString("es-AR");
}

function barPct(value: number | null, max: number): number {
  if (value == null || max <= 0) return 0;
  return Math.max(12, Math.round((value / max) * 100));
}

interface HealthTabProps {
  health: HealthData | null;
  healthLoading: boolean;
}

export function HealthTab({ health, healthLoading }: HealthTabProps) {
  const [pickedDay, setPickedDay] = useState<string | null>(null);
  const byDay = useMemo(() => {
    const map = new Map<string, HealthEntry>();
    for (const entry of health?.entries ?? []) map.set(entry.day, entry);
    return map;
  }, [health?.entries]);

  const weekKeys = useMemo(() => lastDays(7), []);
  const today = todayKey();
  const latest = health?.entries[0] ?? null;
  const selectedDay = pickedDay ?? (byDay.has(today) ? today : latest?.day ?? today);
  const selected = byDay.get(selectedDay) ?? null;
  const hasAny = (health?.entries.length ?? 0) > 0;
  const weekHasData = weekKeys.some((key) => byDay.has(key));
  const maxSteps = Math.max(1, ...weekKeys.map((key) => byDay.get(key)?.steps ?? 0));

  let sub: string | null = null;
  if (selectedDay === today && selected) sub = "Hoy";
  else if (selected) sub = `Último · ${fmtDay(selectedDay)}`;

  const sportLabel = selected?.sportMinutes != null
    ? `${selected.sportMinutes} min${selected.sportType ? ` · ${selected.sportType}` : ""}`
    : null;

  return (
    <section className="ficha-health">
      <div className="ficha-health-head">
        <div className="ficha-health-title">Pasos y sueño</div>
        {sub ? <div className="ficha-health-sub">{sub}</div> : null}
      </div>

      {healthLoading && !health ? (
        <StateBlock kind="loading" title="Cargando salud…" />
      ) : !hasAny ? (
        <div className="ficha-health-empty">Todavía no conectó el reloj ni cargó el día.</div>
      ) : (
        <>
          <div className="ficha-health-kpis">
            <div className="ficha-health-kpi">
              <div className="ficha-kpi-label">Pasos</div>
              <div className="ficha-health-value ta-mono">{fmtSteps(selected?.steps ?? null)}</div>
            </div>
            <div className="ficha-health-kpi">
              <div className="ficha-kpi-label">Sueño</div>
              <div className="ficha-health-value ta-mono">{fmtSleep(selected?.sleepMinutes ?? null)}</div>
            </div>
          </div>

          {sportLabel ? <p className="ficha-health-sport">{sportLabel}</p> : null}

          {weekHasData ? (
            <div className="ficha-week">
              {weekKeys.map((key) => {
                const entry = byDay.get(key);
                const [year, month, day] = key.split("-").map(Number);
                const date = new Date(year, month - 1, day);
                const active = key === selectedDay;
                const stepsPct = barPct(entry?.steps ?? null, maxSteps);
                return (
                  <button
                    key={key}
                    type="button"
                    className="ficha-week-day"
                    data-active={active ? "true" : "false"}
                    data-empty={entry ? "false" : "true"}
                    onClick={() => setPickedDay(key)}
                    aria-label={`${fmtDay(key)}: ${fmtSteps(entry?.steps ?? null)} pasos, ${fmtSleep(entry?.sleepMinutes ?? null)}`}
                  >
                    <span className="ficha-week-label">{WEEKDAY[date.getDay()]}</span>
                    <span className="ficha-week-bars">
                      <span
                        className="ficha-week-bar ficha-week-bar-steps"
                        style={entry?.steps != null ? { height: `${stepsPct}%` } : undefined}
                      />
                    </span>
                    <span className="ficha-week-num">{date.getDate()}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="ficha-health-hint">Esta semana todavía no hay datos.</p>
          )}

          {selected?.notes ? <p className="ficha-health-note">{selected.notes}</p> : null}
        </>
      )}
    </section>
  );
}
