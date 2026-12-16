"use client";

import { useEffect, useState } from "react";
import { Button, Input } from "@/components/ui";
import { useToast } from "@/lib/toast";
import type { StravaAppSettings } from "@regen/types";
import "./assistant-settings-card.css";

export function StravaSettingsCard({
  api,
}: {
  api: { get: <T>(path: string) => Promise<T>; put: <T>(path: string, body: unknown) => Promise<T> };
}) {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<StravaAppSettings | null>(null);
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");

  useEffect(() => {
    let cancelled = false;
    api.get<StravaAppSettings>("/coach/health/strava")
      .then((data) => {
        if (!cancelled) setSettings(data);
      })
      .catch(() => {
        if (!cancelled) toast.error("No se pudo cargar Strava");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [api, toast]);

  async function handleSave() {
    setSaving(true);
    try {
      const body: Record<string, string> = {};
      if (clientId.trim()) body.clientId = clientId.trim();
      if (clientSecret.trim()) body.clientSecret = clientSecret.trim();
      const data = await api.put<StravaAppSettings>("/coach/health/strava", body);
      setSettings(data);
      setClientId("");
      setClientSecret("");
      toast.success("Strava actualizado");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "No se pudo guardar");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="assistant-settings-card muted">Cargando Strava…</div>;
  }

  const ready = !!settings?.hasClientId && !!settings?.hasClientSecret;

  return (
    <div className="assistant-settings-card">
      <p className="assistant-settings-status">
        {ready
          ? `Strava listo (ID ${settings?.clientIdPreview}). Los alumnos lo conectan en Reloj y salud.`
          : "Falta Client ID y Secret. Pegá los de strava.com/settings/api, igual que la key de OpenAI."}
      </p>
      <Input
        label="Client ID"
        inputMode="numeric"
        autoComplete="off"
        value={clientId}
        onChange={(event) => setClientId(event.target.value)}
        placeholder={settings?.clientIdPreview ?? "Client ID"}
      />
      <Input
        label="Client Secret"
        type="password"
        autoComplete="off"
        value={clientSecret}
        onChange={(event) => setClientSecret(event.target.value)}
        placeholder={settings?.clientSecretPreview ? "Dejalo vacío para no cambiarlo" : "Secret de Strava"}
      />
      <Button size="sm" disabled={saving || (!clientId.trim() && !clientSecret.trim())} onClick={() => { void handleSave(); }}>
        {saving ? "Guardando…" : "Guardar"}
      </Button>
    </div>
  );
}
