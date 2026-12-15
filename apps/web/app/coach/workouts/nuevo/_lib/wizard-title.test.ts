import { describe, expect, it } from "vitest";
import { nextStep, prevStep, suggestedIntervalTitle, suggestedWorkoutTitle } from "./wizard-title";

describe("suggestedWorkoutTitle", () => {
  it("joins up to three muscles", () => {
    expect(suggestedWorkoutTitle(["chest"])).toBe("Pecho");
    expect(suggestedWorkoutTitle(["chest", "triceps"])).toBe("Pecho · Tríceps");
  });

  it("truncates longer lists", () => {
    expect(suggestedWorkoutTitle(["chest", "shoulders", "triceps", "core"])).toBe("Pecho · Hombros +2");
  });
});

describe("wizard steps", () => {
  it("walks forward and back", () => {
    expect(nextStep("type")).toBe("muscles");
    expect(nextStep("sets")).toBe("extras");
    expect(nextStep("extras")).toBe("place");
    expect(nextStep("place")).toBeNull();
    expect(prevStep("type")).toBeNull();
    expect(prevStep("exercises")).toBe("muscles");
    expect(prevStep("extras")).toBe("sets");
  });

  it("walks the interval path", () => {
    expect(nextStep("type", "intervals")).toBe("clock");
    expect(nextStep("clock", "intervals")).toBe("exercises");
    expect(nextStep("exercises", "intervals")).toBe("place");
    expect(nextStep("place", "intervals")).toBeNull();
    expect(prevStep("exercises", "intervals")).toBe("clock");
    expect(prevStep("clock", "intervals")).toBe("type");
  });
});

describe("suggestedIntervalTitle", () => {
  it("names the clock", () => {
    expect(suggestedIntervalTitle(20, 10, 8)).toBe("20/10 × 8");
  });
});
