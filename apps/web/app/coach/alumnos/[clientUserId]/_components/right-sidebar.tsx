"use client";

import { Badge, Card, Progress } from "@/components/ui";
import type { ClientDetail } from "./_types";

export function RightSidebar({ client }: { client: ClientDetail }) {
  const weightData = client.weightHistory ?? [];
  const latestWeight = weightData[0]?.weight;
  const prevWeight = weightData[1]?.weight;
  const weightDiff = latestWeight && prevWeight ? (latestWeight - prevWeight).toFixed(1) : null;

  if (!client.assignment?.plan && weightData.length === 0) return null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {client.assignment?.plan && (
        <Card pad={16} className="ficha-plan-dup">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div style={{ fontSize: 13, fontWeight: 600 }}>Plan activo</div>
            {client.assignment.weekNumber != null && (
              <Badge tone="limeSoft">
                S{client.assignment.weekNumber}/{client.assignment.plan.weeksCount}
              </Badge>
            )}
          </div>
          <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: "-.01em" }}>
            {client.assignment.plan.title}
          </div>
          {client.assignment.weekNumber != null && (
            <>
              <Progress
                value={client.assignment.weekNumber}
                total={client.assignment.plan.weeksCount}
                style={{ marginTop: 14 }}
              />
              <div className="ta-mono" style={{ fontSize: 11, color: "var(--text-mute)", marginTop: 6 }}>
                Semana {client.assignment.weekNumber} de {client.assignment.plan.weeksCount}
              </div>
            </>
          )}
        </Card>
      )}

      {weightData.length > 0 && (
        <Card pad={16}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 10 }}>Peso corporal</div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
            <span className="ta-mono" style={{ fontSize: 24, fontWeight: 600 }}>{latestWeight}</span>
            <span style={{ fontSize: 12, color: "var(--text-mute)" }}>kg</span>
            {weightDiff && (
              <span style={{ fontSize: 12, color: Number(weightDiff) < 0 ? "var(--danger)" : "var(--success)", marginLeft: 4 }}>
                {Number(weightDiff) > 0 ? "+" : ""}{weightDiff}kg
              </span>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
