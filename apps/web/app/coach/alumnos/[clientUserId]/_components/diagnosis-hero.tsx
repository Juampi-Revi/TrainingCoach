"use client";

import { useRouter } from "next/navigation";
import { Badge, Button } from "@/components/ui";
import type { ClientDetail, WeeklySummary } from "./_types";
import { daysSince } from "./_utils";

type RiskTone = "ok" | "wait" | "warn" | "danger";

function buildRisk(client: ClientDetail): { label: string; tone: RiskTone; detail: string } {
  const last = client.recentSessions[0];
  const days = last ? daysSince(last.performedAt) : null;
  const hasPlan = client.assignment?.status === "active" && !!client.assignment.plan;

  if (!hasPlan) {
    return { label: "Sin plan", tone: "danger", detail: "Asigná un plan para retomar el seguimiento." };
  }
  if (days == null) {
    return { label: "A la espera", tone: "wait", detail: "El plan ya está. Falta el primer entreno." };
  }
  if (days >= 7) {
    return { label: "Inactiva", tone: "danger", detail: `Sin actividad hace ${days} días.` };
  }
  if (days >= 4) {
    return { label: "Atención", tone: "warn", detail: `Último entreno hace ${days} días.` };
  }
  return {
    label: "On track",
    tone: "ok",
    detail: days === 0 ? "Entrenó hoy." : `Último entreno hace ${days} día${days === 1 ? "" : "s"}.`,
  };
}

function adherenceLabel(week: WeeklySummary | null): { value: string; sub: string } {
  if (!week) return { value: "—", sub: "Esta semana" };
  const done = week.workouts.completed;
  const total = week.workouts.total;
  if (total <= 0) return { value: "—", sub: "Sin planificados" };
  return { value: `${Math.round((done / total) * 100)}%`, sub: `${done}/${total} esta semana` };
}

function badgeTone(tone: RiskTone): "success" | "warn" | "danger" | "neutral" {
  if (tone === "ok") return "success";
  if (tone === "warn") return "warn";
  if (tone === "danger") return "danger";
  return "neutral";
}

export function DiagnosisHero({
  client,
  clientUserId,
  week,
  onMessage,
  onAssignPlan,
}: {
  client: ClientDetail;
  clientUserId: string;
  week: WeeklySummary | null;
  onMessage?: () => void;
  onAssignPlan: () => void;
}) {
  const router = useRouter();
  const risk = buildRisk(client);
  const adherence = adherenceLabel(week);
  const last = client.recentSessions[0] ?? null;
  const lastDays = last ? daysSince(last.performedAt) : null;
  const plan = client.assignment?.plan;
  const hasPlan = client.assignment?.status === "active" && !!plan;

  return (
    <div className="ficha-status" data-tone={risk.tone}>
      <div className="ficha-status-title">
        <span className="ficha-status-kicker">Diagnóstico</span>
        <Badge tone={badgeTone(risk.tone)}>{risk.label}</Badge>
      </div>
      <div className="ficha-status-detail">{risk.detail}</div>
      <div className="ficha-status-stats">
        <div>
          <div className="ficha-kpi-label">Adherencia</div>
          <div className="ficha-stat-value ta-mono">{adherence.value}</div>
          <div className="ficha-stat-sub">{adherence.sub}</div>
        </div>
        <div>
          <div className="ficha-kpi-label">Última sesión</div>
          <div className="ficha-stat-value">{last?.workoutTemplate?.title ?? "—"}</div>
          <div className="ficha-stat-sub">
            {last
              ? `${lastDays === 0 ? "Hoy" : `Hace ${lastDays}d`}${
                  last.energyRating != null ? ` · Energía ${last.energyRating}/10` : ""
                }`
              : "Sin registros"}
          </div>
        </div>
      </div>
      <div className="ficha-hero-actions">
        {onMessage && (
          <Button size="sm" variant="secondary" icon="msg" onClick={onMessage}>
            Mensaje
          </Button>
        )}
        <Button size="sm" variant={hasPlan ? "secondary" : "primary"} icon="calendar" onClick={onAssignPlan}>
          {hasPlan ? "Cambiar plan" : "Asignar plan"}
        </Button>
        {hasPlan && plan && (
          <Button
            size="sm"
            variant="primary"
            icon="book"
            onClick={() => router.push(`/coach/planes/${plan.id}`)}
          >
            Abrir plan
          </Button>
        )}
        {last && (
          <Button
            size="sm"
            variant="secondary"
            icon="activity"
            onClick={() => router.push(`/coach/alumnos/${clientUserId}/sesiones/${last.id}`)}
          >
            Ver última
          </Button>
        )}
      </div>
    </div>
  );
}
