"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth";

function localDay() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function formatSleep(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (rest === 0) return `${hours} h`;
  return `${hours} h ${rest} m`;
}

export function WeekHealthStrip() {
  const { api } = useAuth();
  const [steps, setSteps] = useState<number | null>(null);
  const [sleepMinutes, setSleepMinutes] = useState<number | null>(null);

  const load = useCallback(async () => {
    const day = localDay();
    try {
      const res = await api.get<{ entries: Array<{ steps: number | null; sleepMinutes: number | null }> }>(
        `/client/health?startDate=${day}&endDate=${day}`,
      );
      const entry = res.entries[0];
      setSteps(entry?.steps ?? null);
      setSleepMinutes(entry?.sleepMinutes ?? null);
    } catch {
      setSteps(null);
      setSleepMinutes(null);
    }
  }, [api]);

  useEffect(() => {
    const t = setTimeout(() => { void load(); }, 0);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <Link href="/cuenta/wearable" style={{ textDecoration: "none", color: "inherit" }}>
      <div style={{
        display: "flex",
        gap: 12,
        padding: 14,
        background: "var(--bg-1)",
        border: "1px solid var(--line)",
        borderRadius: 12,
        marginBottom: 12,
      }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 10, color: "var(--text-mute)", textTransform: "uppercase", letterSpacing: ".08em", fontWeight: 600 }}>
            Pasos
          </div>
          <div className="ta-mono" style={{ fontSize: 18, fontWeight: 700, marginTop: 2 }}>
            {steps != null ? steps.toLocaleString("es-AR") : "—"}
          </div>
        </div>
        <div style={{ width: 1, background: "var(--line)" }} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 10, color: "var(--text-mute)", textTransform: "uppercase", letterSpacing: ".08em", fontWeight: 600 }}>
            Sueño
          </div>
          <div className="ta-mono" style={{ fontSize: 18, fontWeight: 700, marginTop: 2 }}>
            {sleepMinutes != null ? formatSleep(sleepMinutes) : "—"}
          </div>
        </div>
      </div>
    </Link>
  );
}
