import { useState, useCallback, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/lib/toast";
import { ApiError } from "@/lib/api";
import { ProviderConfig } from "../_types";

function errorMessage(err: unknown, fallback: string) {
  return err instanceof ApiError ? err.message : fallback;
}

export function useProviderConnection() {
  const { api } = useAuth();
  const toast = useToast();
  const [providers, setProviders] = useState<ProviderConfig[]>([]);
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [syncing, setSyncing] = useState<Record<string, boolean>>({});
  const [fetchingStatus, setFetchingStatus] = useState(true);

  const fetchStatus = useCallback(async () => {
    setFetchingStatus(true);
    try {
      const res = await api.get<{ providers: ProviderConfig[] }>("/client/sync");
      setProviders(res.providers);
    } catch {
      toast.error("No se pudieron cargar los dispositivos");
    } finally {
      setFetchingStatus(false);
    }
  }, [api, toast]);

  useEffect(() => {
    void fetchStatus();
  }, [fetchStatus]);

  const connect = useCallback(async (providerId: string) => {
    setLoading((prev) => ({ ...prev, [providerId]: true }));
    try {
      const data = await api.post<{ authUrl?: string }>("/client/sync", { provider: providerId });
      return { ok: true as const, data };
    } catch (err: unknown) {
      toast.error(errorMessage(err, "Error al iniciar la conexión"));
      return { ok: false as const, data: undefined };
    } finally {
      setLoading((prev) => ({ ...prev, [providerId]: false }));
    }
  }, [api, toast]);

  const disconnect = useCallback(async (providerId: string) => {
    setLoading((prev) => ({ ...prev, [providerId]: true }));
    try {
      await api.del(`/client/sync?provider=${encodeURIComponent(providerId)}`);
      await fetchStatus();
    } catch (err: unknown) {
      toast.error(errorMessage(err, "No se pudo desconectar"));
    } finally {
      setLoading((prev) => ({ ...prev, [providerId]: false }));
    }
  }, [api, fetchStatus, toast]);

  const sync = useCallback(async (providerId: string) => {
    setSyncing((prev) => ({ ...prev, [providerId]: true }));
    try {
      const path = providerId === "google_health" ? "google-health" : providerId;
      await api.post(`/client/sync/${path}/sync`);
      await fetchStatus();
      return { ok: true as const };
    } catch (err: unknown) {
      toast.error(errorMessage(err, "Error en la sincronización"));
      return { ok: false as const };
    } finally {
      setSyncing((prev) => ({ ...prev, [providerId]: false }));
    }
  }, [api, fetchStatus, toast]);

  return { providers, loading, syncing, fetchingStatus, connect, disconnect, sync, refetch: fetchStatus };
}
