"use client";

import { StateBlock } from "@/components/ui";
import { DAY_SHORT } from "@/lib/constants";
import type { WizardPlanOption } from "../_lib/wizard-types";

export function WizardPlace({
  plans,
  loading,
  error,
  planId,
  weekNumber,
  day,
  selected,
  onPlan,
  onWeek,
  onDay,
}: {
  plans: WizardPlanOption[];
  loading: boolean;
  error: string | null;
  planId: string | null;
  weekNumber: number;
  day: number;
  selected: WizardPlanOption | null;
  onPlan: (id: string) => void;
  onWeek: (week: number) => void;
  onDay: (day: number) => void;
}) {
  const days = DAY_SHORT.slice(0, selected?.periodDays ?? 7);
  const weeks = selected ? Array.from({ length: selected.weeksCount }, (_, i) => i + 1) : [];

  return (
    <div className="wizard-body">
      <div>
        <h1 className="wizard-heading">¿En qué día lo ponemos?</h1>
        <p className="wizard-sub">Elegí plan, semana y día. Si no, lo guardamos igual y lo asignás después.</p>
      </div>
      {error && <StateBlock kind="error" title="No se pudieron cargar planes" body={error} />}
      {loading && plans.length === 0 && <StateBlock kind="loading" title="Cargando planes…" />}
      {!loading && plans.length === 0 && !error && (
        <StateBlock kind="empty" title="Todavía no hay planes" body="Guardá el entreno y armá el plan después." />
      )}
      {plans.length > 0 && (
        <>
          <div className="wizard-ex-meta">Plan</div>
          <div className="wizard-muscle-grid">
            {plans.map((plan) => (
              <button
                key={plan.id}
                type="button"
                className={`wizard-muscle${plan.id === planId ? " is-on" : ""}`}
                onClick={() => onPlan(plan.id)}
              >
                {plan.title}
              </button>
            ))}
          </div>
          {weeks.length > 1 && (
            <>
              <div className="wizard-ex-meta">Semana</div>
              <div className="wizard-muscle-grid">
                {weeks.map((week) => (
                  <button
                    key={week}
                    type="button"
                    className={`wizard-muscle${week === weekNumber ? " is-on" : ""}`}
                    onClick={() => onWeek(week)}
                  >
                    Sem {week}
                  </button>
                ))}
              </div>
            </>
          )}
          <div className="wizard-ex-meta">Día</div>
          <div className="wizard-muscle-grid">
            {days.map((label, index) => (
              <button
                key={label}
                type="button"
                className={`wizard-muscle${index === day ? " is-on" : ""}`}
                onClick={() => onDay(index)}
              >
                {label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
