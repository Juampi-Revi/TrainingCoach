import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import type { PlanSummary } from "@regen/types";

export function todayIsoDate() {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

export function useAssignPlan(clientUserId: string) {
  const { api } = useAuth();
  const [plans, setPlans] = useState<PlanSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .get<PlanSummary[]>("/coach/plans")
      .then((next) => {
        if (!cancelled) setPlans(next);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setPlans([]);
        setError(e instanceof Error ? e.message : "No se pudieron cargar los planes");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [api]);

  const assign = useCallback(
    async (planId: string) => {
      setSavingId(planId);
      setError(null);
      try {
        return await api.post<{ plan: { id: string; title: string; weeksCount: number } }>(
          `/coach/clients/${clientUserId}`,
          { planId, startDate: todayIsoDate() },
        );
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "No se pudo asignar");
        throw e;
      } finally {
        setSavingId(null);
      }
    },
    [api, clientUserId],
  );

  return { plans, loading, error, savingId, assign };
}
