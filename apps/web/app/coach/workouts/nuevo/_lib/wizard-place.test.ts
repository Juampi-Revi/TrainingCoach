import { describe, expect, it } from "vitest";
import { parsePlaceQuery } from "./wizard-place";

describe("parsePlaceQuery", () => {
  it("defaults when empty", () => {
    expect(parsePlaceQuery(new URLSearchParams())).toEqual({
      planId: null,
      weekNumber: 1,
      day: 0,
    });
  });

  it("reads plan week and day", () => {
    expect(parsePlaceQuery(new URLSearchParams("planId=abc&week=2&day=3"))).toEqual({
      planId: "abc",
      weekNumber: 2,
      day: 3,
    });
  });

  it("rejects invalid numbers", () => {
    expect(parsePlaceQuery(new URLSearchParams("week=0&day=-1"))).toEqual({
      planId: null,
      weekNumber: 1,
      day: 0,
    });
  });
});
