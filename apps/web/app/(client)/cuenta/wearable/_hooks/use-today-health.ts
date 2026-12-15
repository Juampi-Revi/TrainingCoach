import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/lib/toast";

function localDay() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function useTodayHealth() {
  const { api } = useAuth();
  const toast = useToast();
  const [steps, setSteps] = useState<number | null>(null);
  const [sleepMinutes, setSleepMinutes] = useState<number | null>(null);

  const load = useCallback(async () => {
    const day = localDay();
    try {
      const res = await api.get<{ entries: Array<{ steps: number | null; sleepMinutes: number | null }> }>(
        `/client/health?startDate=${day}&endDate=${day}`,
      );
      const entry = res.entries[0];
      setSteps(entry?.steps ?? null);
      setSleepMinutes(entry?.sleepMinutes ?? null);
    } catch {
      toast.error("No se pudieron cargar pasos y sueño");
      setSteps(null);
      setSleepMinutes(null);
    }
  }, [api, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  return { steps, sleepMinutes, refetch: load };
}
