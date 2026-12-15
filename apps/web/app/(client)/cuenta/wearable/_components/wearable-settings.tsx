"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import { ProviderCard, ProviderCardSkeleton } from "./provider-card";
import { AlertBanner, InfoCard, PrivacyNote } from "./garmin-modal";
import { AmazfitGuide } from "./amazfit-guide";
import { TodayHealth } from "./today-health";
import { useProviderConnection } from "../_hooks/use-wearable-connection";
import { useTodayHealth } from "../_hooks/use-today-health";
import { PROVIDER_CONNECTED_MESSAGES, PROVIDER_ERROR_MESSAGES } from "../_types";
import "../_styles.css";

type Props = {
  backHref: string;
  backLabel?: string;
};

export function WearableSettings({ backHref, backLabel = "Cuenta" }: Props) {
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
        <Button variant="outline" size="sm" icon="chevL" onClick={() => router.push(backHref)}>
          {backLabel}
        </Button>
        <h1 className="wearable-title">Reloj y salud</h1>
        <p className="wearable-subtitle">
          Google Health, Garmin y Strava. Amazfit/Zepp no tiene login propio: entra por Google Health o Strava.
        </p>
      </div>

      {error && <AlertBanner message={error} type="error" onDismiss={() => setError(null)} />}
      {success && <AlertBanner message={success} type="success" onDismiss={() => setSuccess(null)} />}

      <TodayHealth steps={health.steps} sleepMinutes={health.sleepMinutes} />

      <AmazfitGuide
        googleHealth={providers.find((row) => row.id === "google_health")}
        strava={providers.find((row) => row.id === "strava")}
        connecting={!!loading.google_health || !!loading.strava}
        onConnect={(providerId) => { void handleConnect(providerId); }}
      />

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
          "Google Health: pasos y sueño de Fitbit, Pixel o Health Connect (Amazfit en Android si Zepp comparte)",
          "Garmin: pasos y sueño cuando el reloj sube a Garmin Connect",
          "Strava: entrenamientos. Amazfit/Zepp puede mandar corridas a Strava",
        ]}
      />

      <PrivacyNote />
    </div>
  );
}
