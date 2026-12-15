import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/auth";
import type { CoachClientSummary } from "@regen/types";
import { groupRoster } from "../_lib/roster";

export function useRoster() {
  const { api } = useAuth();
  const [clients, setClients] = useState<CoachClientSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setClients(await api.get<CoachClientSummary[]>("/coach/clients"));
    } catch (e: unknown) {
      setClients([]);
      setError(e instanceof Error ? e.message : "No se pudieron cargar los alumnos");
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter((c) => (c.name ?? c.email).toLowerCase().includes(q));
  }, [clients, search]);

  const groups = useMemo(() => groupRoster(filtered), [filtered]);

  const addClient = useCallback((client: CoachClientSummary) => {
    setClients((prev) => [...prev, client]);
  }, []);

  return { clients, groups, loading, error, search, setSearch, addClient, refetch: load };
}
