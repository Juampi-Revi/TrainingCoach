import type { CoachClientSummary } from "@regen/types";

export type RosterBucket = "today" | "missing" | "noPlan";

export type RosterGroups = {
  today: CoachClientSummary[];
  missing: CoachClientSummary[];
  noPlan: CoachClientSummary[];
};

function startOfLocalDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

export function calendarDaysAgo(iso: string | null | undefined, now = new Date()): number | null {
  if (!iso) return null;
  const then = new Date(iso);
  if (!Number.isFinite(then.getTime())) return null;
  return Math.max(0, Math.round((startOfLocalDay(now) - startOfLocalDay(then)) / 86400000));
}

export function hasActivePlan(client: CoachClientSummary): boolean {
  return client.assignment?.status === "active";
}

export function rosterBucket(client: CoachClientSummary, now = new Date()): RosterBucket {
  if (!hasActivePlan(client)) return "noPlan";
  const days = calendarDaysAgo(client.lastSession?.performedAt, now);
  if (days === 0) return "today";
  return "missing";
}

export function lastSessionLabel(client: CoachClientSummary, now = new Date()): string {
  const days = calendarDaysAgo(client.lastSession?.performedAt, now);
  if (days === null) return "Nunca entrenó";
  if (days === 0) {
    const status = client.lastSession?.status;
    if (status === "in_progress" || status === "partial") return "Hoy · a medias";
    return "Hoy";
  }
  if (days === 1) return "Ayer";
  return `Hace ${days}d`;
}

function byName(a: CoachClientSummary, b: CoachClientSummary): number {
  return (a.name ?? a.email).localeCompare(b.name ?? b.email, "es");
}

function byOldestSession(a: CoachClientSummary, b: CoachClientSummary, now: Date): number {
  const da = calendarDaysAgo(a.lastSession?.performedAt, now);
  const db = calendarDaysAgo(b.lastSession?.performedAt, now);
  if (da === null && db === null) return byName(a, b);
  if (da === null) return -1;
  if (db === null) return 1;
  if (db !== da) return db - da;
  return byName(a, b);
}

export function groupRoster(clients: CoachClientSummary[], now = new Date()): RosterGroups {
  const groups: RosterGroups = { today: [], missing: [], noPlan: [] };
  for (const client of clients) {
    groups[rosterBucket(client, now)].push(client);
  }
  groups.today.sort(byName);
  groups.missing.sort((a, b) => byOldestSession(a, b, now));
  groups.noPlan.sort(byName);
  return groups;
}
