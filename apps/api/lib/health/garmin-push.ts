import { NormalizedDailyMetrics } from "./types";

export type GarminPushKind = "dailies" | "sleeps" | "activities" | "deregistrations";

export interface GarminParsedDay {
  garminUserId: string;
  providerRef: string;
  metric: NormalizedDailyMetrics;
}

const ACTIVITY_TYPE: Record<string, string> = {
  RUNNING: "run",
  CYCLING: "cycle",
  SWIMMING: "swim",
  WALKING: "walk",
  HIKING: "walk",
  STRENGTH_TRAINING: "workout",
  FITNESS_EQUIPMENT: "workout",
};

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function num(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

function str(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value : undefined;
}

function minutesFromSeconds(value: unknown): number | undefined {
  const seconds = num(value);
  if (seconds == null) return undefined;
  return Math.round(seconds / 60);
}

function dayDate(row: Record<string, unknown>): Date {
  const calendarDate = str(row.calendarDate);
  if (calendarDate) return new Date(`${calendarDate}T00:00:00.000Z`);
  const start = num(row.startTimeInSeconds);
  if (start != null) return new Date(start * 1000);
  return new Date();
}

function summaries(body: unknown, key: string): Record<string, unknown>[] {
  const record = asRecord(body);
  const raw = record?.[key] ?? (Array.isArray(body) ? body : []);
  if (!Array.isArray(raw)) return [];
  return raw.map(asRecord).filter((row): row is Record<string, unknown> => row !== null);
}

function garminUserId(row: Record<string, unknown>): string | null {
  return str(row.userId) ?? null;
}

export function isGarminPushKind(value: string): value is GarminPushKind {
  return value === "dailies" || value === "sleeps" || value === "activities" || value === "deregistrations";
}

export function parseGarminPush(kind: GarminPushKind, body: unknown): {
  days: GarminParsedDay[];
  deregisterIds: string[];
} {
  if (kind === "deregistrations") {
    return {
      days: [],
      deregisterIds: summaries(body, "deregistrations")
        .map(garminUserId)
        .filter((id): id is string => Boolean(id)),
    };
  }

  const key = kind;
  const days: GarminParsedDay[] = [];
  for (const row of summaries(body, key)) {
    const userId = garminUserId(row);
    if (!userId) continue;
    const date = dayDate(row);
    const dateKey = date.toISOString().split("T")[0];
    const summaryId = str(row.summaryId) ?? `${kind}_${dateKey}`;
    const metric: NormalizedDailyMetrics = { date };

    if (kind === "dailies") {
      metric.steps = num(row.steps);
      metric.distanceMeters = num(row.distanceInMeters) != null
        ? Math.round(num(row.distanceInMeters) as number)
        : undefined;
      metric.calories = num(row.activeKilocalories);
      const moderate = num(row.moderateIntensityDurationInSeconds) ?? 0;
      const vigorous = num(row.vigorousIntensityDurationInSeconds) ?? 0;
      const active = minutesFromSeconds(moderate + vigorous) ?? minutesFromSeconds(row.activeTimeInSeconds);
      metric.activeMinutes = active;
      metric.restingHeartRate = num(row.restingHeartRateInBeatsPerMinute);
      metric.avgHeartRate = num(row.averageHeartRateInBeatsPerMinute);
      metric.maxHeartRate = num(row.maxHeartRateInBeatsPerMinute);
      metric.stress = num(row.averageStressLevel);
    }

    if (kind === "sleeps") {
      metric.sleepMinutes = minutesFromSeconds(row.durationInSeconds);
      metric.deepSleepMinutes = minutesFromSeconds(row.deepSleepDurationInSeconds);
      metric.lightSleepMinutes = minutesFromSeconds(row.lightSleepDurationInSeconds);
      metric.remSleepMinutes = minutesFromSeconds(row.remSleepInSeconds ?? row.remSleepDurationInSeconds);
    }

    if (kind === "activities") {
      const activityMinutes = minutesFromSeconds(row.durationInSeconds) ?? 0;
      metric.activeMinutes = activityMinutes;
      metric.calories = num(row.activeKilocalories);
      metric.distanceMeters = num(row.distanceInMeters) != null
        ? Math.round(num(row.distanceInMeters) as number)
        : undefined;
      metric.activities = [{
        type: ACTIVITY_TYPE[str(row.activityType) ?? ""] || "workout",
        minutes: activityMinutes,
        calories: num(row.activeKilocalories),
        distanceMeters: metric.distanceMeters,
      }];
    }

    days.push({ garminUserId: userId, providerRef: `${kind}_${summaryId}`, metric });
  }

  return { days, deregisterIds: [] };
}
