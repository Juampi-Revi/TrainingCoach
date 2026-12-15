"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import { ProviderCard, ProviderCardSkeleton } from "./_components/provider-card";
import { AlertBanner, InfoCard, PrivacyNote } from "./_components/garmin-modal";
import { TodayHealth } from "./_components/today-health";
import { useProviderConnection } from "./_hooks/use-wearable-connection";
import { useTodayHealth } from "./_hooks/use-today-health";
import { PROVIDER_CONNECTED_MESSAGES, PROVIDER_ERROR_MESSAGES } from "./_types";
import "./_styles.css";

export default function WearableSettingsPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const { providers, loading, syncing, fetchingStatus, connect, disconnect, sync } = useProviderConnection();
  const health = useTodayHealth();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const connected = params.get("connected");
    const err = params.get("error");
    if (connected) setSuccess(PROVIDER_CONNECTED_MESSAGES[connected] || "Conectado");
    else if (err) setError(PROVIDER_ERROR_MESSAGES[err] || "Error desconocido");
    window.history.replaceState({}, "", window.location.pathname);
  }, []);

  const handleConnect = useCallback(async (providerId: string) => {
    setError(null);
    setSuccess(null);
    const result = await connect(providerId);
    if (result.ok && result.data?.authUrl) {
      setSuccess("Redirigiendo para autorizar...");
      window.location.href = result.data.authUrl;
    }
  }, [connect]);

  const handleDisconnect = useCallback(async (providerId: string, name: string) => {
    if (!confirm(`¿Desconectar ${name}?`)) return;
    await disconnect(providerId);
    setSuccess(`${name} desconectado`);
    await health.refetch();
  }, [disconnect, health]);

  const handleSync = useCallback(async (providerId: string) => {
    const result = await sync(providerId);
    if (result.ok) {
      setSuccess("Sincronización completada");
      await health.refetch();
    }
  }, [sync, health]);

  return (
    <div className="wearable-page">
      <div className="wearable-header">
        <Button variant="outline" size="sm" icon="chevL" onClick={() => router.push("/cuenta")}>
          Cuenta
        </Button>
        <h1 className="wearable-title">Reloj y salud</h1>
        <p className="wearable-subtitle">
          Google Health (pasos y sueño), Garmin oficial y Strava (entrenos). Sin usuario ni contraseña del reloj.
        </p>
      </div>

      {error && <AlertBanner message={error} type="error" onDismiss={() => setError(null)} />}
      {success && <AlertBanner message={success} type="success" onDismiss={() => setSuccess(null)} />}

      <TodayHealth steps={health.steps} sleepMinutes={health.sleepMinutes} />

      <div className="providers-list">
        {fetchingStatus
          ? <ProviderCardSkeleton />
          : providers.map((provider) => (
            <ProviderCard
              key={provider.id}
              provider={provider}
              isLoading={loading[provider.id] || false}
              isSyncing={syncing[provider.id] || false}
              onConnect={() => handleConnect(provider.id)}
              onDisconnect={() => handleDisconnect(provider.id, provider.name)}
              onSync={() => handleSync(provider.id)}
            />
          ))
        }
      </div>

      <InfoCard
        title="Qué se sincroniza"
        items={[
          "Google Health: pasos y sueño de Fitbit, Pixel o Health Connect",
          "Garmin: pasos y sueño cuando el reloj sube a Garmin Connect",
          "Strava: entrenamientos. Amazfit puede mandar corridas a Strava",
        ]}
      />

      <PrivacyNote />
    </div>
  );
}
