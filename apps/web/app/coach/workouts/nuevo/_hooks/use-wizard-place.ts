import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/auth";
import type { WizardPlanOption } from "../_lib/wizard-types";

export function useWizardPlace(
  enabled: boolean,
  initial?: { planId?: string | null; weekNumber?: number; day?: number },
) {
  const { api } = useAuth();
  const [plans, setPlans] = useState<WizardPlanOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [planId, setPlanId] = useState<string | null>(initial?.planId ?? null);
  const [weekNumber, setWeekNumber] = useState(initial?.weekNumber ?? 1);
  const [day, setDay] = useState(initial?.day ?? 0);

  const load = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    setError(null);
    try {
      const next = await api.get<WizardPlanOption[]>("/coach/plans");
      setPlans(next);
      setPlanId((prev) => (prev && next.some((p) => p.id === prev) ? prev : next[0]?.id ?? null));
    } catch (e: unknown) {
      setPlans([]);
      setError(e instanceof Error ? e.message : "No se pudieron cargar los planes");
    } finally {
      setLoading(false);
    }
  }, [api, enabled]);

  useEffect(() => {
    void load();
  }, [load]);

  const selected = useMemo(() => plans.find((p) => p.id === planId) ?? null, [planId, plans]);

  useEffect(() => {
    if (!selected) return;
    if (weekNumber > selected.weeksCount) setWeekNumber(1);
    if (day >= selected.periodDays) setDay(0);
  }, [day, selected, weekNumber]);

  return {
    plans, loading, error, planId, setPlanId, selected, weekNumber, setWeekNumber, day, setDay,
  };
}
