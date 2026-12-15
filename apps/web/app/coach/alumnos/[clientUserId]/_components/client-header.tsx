"use client";

import { Avatar, Badge } from "@/components/ui";
import type { ClientDetail } from "./_types";
import { daysSince, normalizeEnergyRating } from "./_utils";
import type { SessionSummary } from "@regen/types";

function buildKpis(
  sessions: SessionSummary[],
  completed: SessionSummary[],
  energyAvg: number | null,
  latestWeight: number | undefined,
) {
  return [
    { l: "Sesiones", v: String(completed.length) },
    { l: "Última", v: sessions[0] ? `Hace ${daysSince(sessions[0].performedAt)}d` : "—" },
    { l: "Energía", v: energyAvg != null ? `${energyAvg.toFixed(1)}/5` : "—" },
    { l: "Peso", v: latestWeight ? `${latestWeight}kg` : "—" },
  ];
}

export function ClientHeader({
  client,
  onToggleAssistant,
  togglingAssistant,
}: {
  client: ClientDetail;
  onToggleAssistant: (enabled: boolean) => void;
  togglingAssistant: boolean;
}) {
  const name = client.name ?? client.email;
  const sessions = client.recentSessions ?? [];
  const completed = sessions.filter((s) => s.status === "completed");
  const energyVals = completed
    .map((s) => normalizeEnergyRating(s.energyRating))
    .filter((v): v is number => v != null);
  const energyAvg = energyVals.length
    ? energyVals.reduce((a, b) => a + b, 0) / energyVals.length
    : null;
  const latestWeight = client.weightHistory?.[0]?.weight;
  const kpis = buildKpis(sessions, completed, energyAvg, latestWeight);
  const active = client.assignment?.status === "active";

  return (
    <div className="ficha-head">
      <div className="ficha-identity">
        <Avatar name={name} size={52} tone="var(--lime)" textColor="var(--text-on-accent)" />
        <div className="ficha-identity-copy">
          <div className="ficha-name-row">
            <div className="ficha-name">{name}</div>
            <Badge tone={active ? "success" : "neutral"}>{active ? "Activo" : "Sin plan"}</Badge>
            {client.assistantBeta ? <Badge tone="limeSoft">Asistente</Badge> : null}
          </div>
          <div className="ficha-email">{client.email}</div>
          {client.assignment?.plan && (
            <div className="ficha-plan-chip">
              <Badge tone="neutral">{client.assignment.plan.title}</Badge>
            </div>
          )}
        </div>
      </div>
      <div className="ficha-kpis">
        {kpis.map((m) => (
          <div key={m.l} className="ficha-kpi">
            <div className="ficha-kpi-label">{m.l}</div>
            <div className="ficha-kpi-value ta-mono">{m.v}</div>
          </div>
        ))}
      </div>
      <div className="ficha-assistant">
        <div>
          <div className="ficha-assistant-title">Asistente de nutrición</div>
          <div className="ficha-assistant-copy">Chat de comidas, ideas y macros en la app del alumno</div>
        </div>
        <button
          type="button"
          className={`ficha-assistant-toggle${client.assistantBeta ? " on" : ""}`}
          disabled={togglingAssistant}
          aria-pressed={client.assistantBeta}
          aria-label={client.assistantBeta ? "Desactivar asistente" : "Activar asistente"}
          onClick={() => onToggleAssistant(!client.assistantBeta)}
        >
          <span />
        </button>
      </div>
    </div>
  );
}
