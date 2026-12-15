import { describe, expect, it } from "vitest";
import type { CoachClientSummary } from "@regen/types";
import { calendarDaysAgo, groupRoster, lastSessionLabel, rosterBucket } from "./roster";

const now = new Date("2026-12-12T18:00:00");

function client(partial: Partial<CoachClientSummary> & Pick<CoachClientSummary, "id" | "email">): CoachClientSummary {
  return {
    name: partial.name ?? partial.email,
    relationStatus: "active",
    assignment: partial.assignment ?? { status: "active", plan: { id: "p", title: "Plan", weeksCount: 4 } },
    lastSession: partial.lastSession ?? null,
    ...partial,
  };
}

describe("calendarDaysAgo", () => {
  it("counts calendar days, not rolling 24h", () => {
    expect(calendarDaysAgo("2026-12-12T01:00:00", now)).toBe(0);
    expect(calendarDaysAgo("2026-12-11T23:00:00", now)).toBe(1);
    expect(calendarDaysAgo("2026-12-05T18:00:00", now)).toBe(7);
    expect(calendarDaysAgo(null, now)).toBeNull();
  });
});

describe("rosterBucket", () => {
  it("splits today, missing and no plan", () => {
    expect(rosterBucket(client({ id: "1", email: "a", lastSession: { performedAt: "2026-12-12T10:00:00", status: "completed" } }), now)).toBe("today");
    expect(rosterBucket(client({ id: "2", email: "b", lastSession: { performedAt: "2026-12-10T10:00:00", status: "completed" } }), now)).toBe("missing");
    expect(rosterBucket(client({ id: "3", email: "c", assignment: null, lastSession: null }), now)).toBe("noPlan");
  });
});

describe("lastSessionLabel", () => {
  it("names today, mid-session, yesterday and never", () => {
    expect(lastSessionLabel(client({ id: "1", email: "a", lastSession: { performedAt: "2026-12-12T10:00:00", status: "completed" } }), now)).toBe("Hoy");
    expect(lastSessionLabel(client({ id: "2", email: "b", lastSession: { performedAt: "2026-12-12T10:00:00", status: "in_progress" } }), now)).toBe("Hoy · a medias");
    expect(lastSessionLabel(client({ id: "3", email: "c", lastSession: { performedAt: "2026-12-11T10:00:00", status: "completed" } }), now)).toBe("Ayer");
    expect(lastSessionLabel(client({ id: "4", email: "d", lastSession: null }), now)).toBe("Nunca entrenó");
  });
});

describe("groupRoster", () => {
  it("puts the quiet ones first in missing", () => {
    const grouped = groupRoster(
      [
        client({ id: "hoy", email: "hoy@x", name: "Hoy", lastSession: { performedAt: "2026-12-12T09:00:00", status: "completed" } }),
        client({ id: "ayer", email: "ayer@x", name: "Ayer", lastSession: { performedAt: "2026-12-11T09:00:00", status: "completed" } }),
        client({ id: "viejo", email: "viejo@x", name: "Viejo", lastSession: null }),
      ],
      now,
    );
    expect(grouped.today.map((c) => c.id)).toEqual(["hoy"]);
    expect(grouped.missing.map((c) => c.id)).toEqual(["viejo", "ayer"]);
  });
});
