import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import type { CatalogExercise } from "../_lib/wizard-types";

export function useWizardCatalog(
  muscles: string[],
  search: string,
  enabled: boolean,
  mode: "muscles" | "all" = "muscles",
) {
  const { api } = useAuth();
  const [items, setItems] = useState<CatalogExercise[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchCatalog = useCallback(async () => {
    if (!enabled || (mode === "muscles" && muscles.length === 0)) {
      setItems([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set("limit", "80");
      if (mode === "muscles") params.set("muscle", muscles.join(","));
      const q = search.trim();
      if (q) params.set("q", q);
      const next = await api.get<CatalogExercise[]>(`/coach/exercises?${params.toString()}`);
      setItems(next);
    } catch (e: unknown) {
      setItems([]);
      setError(e instanceof Error ? e.message : "No se pudieron cargar ejercicios");
    } finally {
      setLoading(false);
    }
  }, [api, enabled, mode, muscles, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchCatalog();
    }, search ? 220 : 0);
    return () => window.clearTimeout(timer);
  }, [fetchCatalog, search]);

  return { items, loading, error, refetch: fetchCatalog };
}
