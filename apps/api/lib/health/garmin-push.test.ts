import { describe, expect, it } from "vitest";
import { parseGarminPush } from "./garmin-push";

describe("parseGarminPush", () => {
  it("maps a dailies push to steps and sleep-ready day metrics", () => {
    const parsed = parseGarminPush("dailies", {
      dailies: [{
        userId: "garmin-user-1",
        summaryId: "sum-1",
        calendarDate: "2026-12-14",
        steps: 8421,
        distanceInMeters: 6100.4,
        activeKilocalories: 390,
        moderateIntensityDurationInSeconds: 600,
        vigorousIntensityDurationInSeconds: 300,
        restingHeartRateInBeatsPerMinute: 48,
      }],
    });

    expect(parsed.days).toHaveLength(1);
    expect(parsed.days[0]?.garminUserId).toBe("garmin-user-1");
    expect(parsed.days[0]?.metric.steps).toBe(8421);
    expect(parsed.days[0]?.metric.distanceMeters).toBe(6100);
    expect(parsed.days[0]?.metric.activeMinutes).toBe(15);
    expect(parsed.days[0]?.metric.restingHeartRate).toBe(48);
  });

  it("maps sleep durations in minutes", () => {
    const parsed = parseGarminPush("sleeps", {
      sleeps: [{
        userId: "garmin-user-1",
        summaryId: "sleep-1",
        calendarDate: "2026-12-14",
        durationInSeconds: 25200,
        deepSleepDurationInSeconds: 3600,
        lightSleepDurationInSeconds: 14400,
        remSleepInSeconds: 7200,
      }],
    });

    expect(parsed.days[0]?.metric.sleepMinutes).toBe(420);
    expect(parsed.days[0]?.metric.deepSleepMinutes).toBe(60);
    expect(parsed.days[0]?.metric.remSleepMinutes).toBe(120);
  });

  it("collects deregistration user ids", () => {
    const parsed = parseGarminPush("deregistrations", {
      deregistrations: [{ userId: "gone-1" }, { userId: "gone-2" }],
    });
    expect(parsed.deregisterIds).toEqual(["gone-1", "gone-2"]);
    expect(parsed.days).toEqual([]);
  });
});
