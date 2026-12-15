"use client";

import { useEffect, useState } from "react";
import { Button, Input } from "@/components/ui";
import { useToast } from "@/lib/toast";
import type { AssistantAppSettings } from "@regen/types";
import "./assistant-settings-card.css";

export function AssistantSettingsCard({
  api,
}: {
  api: { get: <T>(path: string) => Promise<T>; put: <T>(path: string, body: unknown) => Promise<T> };
}) {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<AssistantAppSettings | null>(null);
  const [openaiApiKey, setOpenaiApiKey] = useState("");
  const [openaiModel, setOpenaiModel] = useState("");
  const [monthlyBudgetUsd, setMonthlyBudgetUsd] = useState("20");

  useEffect(() => {
    let cancelled = false;
    api.get<AssistantAppSettings>("/coach/assistant/settings")
      .then((data) => {
        if (cancelled) return;
        setSettings(data);
        setOpenaiModel(data.model);
        setMonthlyBudgetUsd(String(data.monthlyBudgetUsd));
      })
      .catch(() => {
        if (!cancelled) toast.error("No se pudo cargar el asistente");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [api, toast]);

  async function handleSave() {
    setSaving(true);
    try {
      const body: Record<string, string | number> = {
        openaiModel: openaiModel.trim(),
        monthlyBudgetUsd: Number(monthlyBudgetUsd),
      };
      if (openaiApiKey.trim()) body.openaiApiKey = openaiApiKey.trim();
      const data = await api.put<AssistantAppSettings>("/coach/assistant/settings", body);
      setSettings(data);
      setOpenaiApiKey("");
      setOpenaiModel(data.model);
      setMonthlyBudgetUsd(String(data.monthlyBudgetUsd));
      toast.success("Asistente actualizado");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "No se pudo guardar");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="assistant-settings-card muted">Cargando asistente…</div>;
  }

  return (
    <div className="assistant-settings-card">
      <p className="assistant-settings-status">
        {settings?.hasKey
          ? `Key cargada (${settings.keyPreview}). Los alumnos se habilitan uno por uno en su ficha.`
          : "Falta la API key. Sin ella el chat de nutrición no puede responder."}
      </p>
      <Input
        label="API key de OpenAI"
        type="password"
        autoComplete="off"
        value={openaiApiKey}
        onChange={(event) => setOpenaiApiKey(event.target.value)}
        placeholder={settings?.keyPreview ? "Dejala vacía para no cambiarla" : "sk-…"}
      />
      <Input
        label="Modelo"
        value={openaiModel}
        onChange={(event) => setOpenaiModel(event.target.value)}
        placeholder="gpt-6-luna"
      />
      <Input
        label="Presupuesto mensual (USD)"
        type="number"
        min={1}
        max={500}
        value={monthlyBudgetUsd}
        onChange={(event) => setMonthlyBudgetUsd(event.target.value)}
      />
      <Button size="sm" disabled={saving} onClick={() => { void handleSave(); }}>
        {saving ? "Guardando…" : "Guardar"}
      </Button>
    </div>
  );
}
