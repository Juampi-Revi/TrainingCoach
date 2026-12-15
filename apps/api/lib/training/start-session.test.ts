import { describe, expect, it } from "vitest";
import { isReusableOpenSession, splitOpenSessions } from "./start-session";

function s(id: string, templateId: string, pwwId: string | null) {
  return { id, workoutTemplateId: templateId, planWeekWorkoutId: pwwId };
}

describe("isReusableOpenSession", () => {
  it("reuses the same template with a matching or empty plan cell", () => {
    expect(isReusableOpenSession(s("1", "A", "p1"), "A", "p1")).toBe(true);
    expect(isReusableOpenSession(s("1", "A", null), "A", "p1")).toBe(true);
    expect(isReusableOpenSession(s("1", "A", "p2"), "A", "p1")).toBe(false);
    expect(isReusableOpenSession(s("1", "B", "p1"), "A", "p1")).toBe(false);
  });
});

describe("splitOpenSessions", () => {
  it("flags a different in-progress workout as a conflict", () => {
    const split = splitOpenSessions([s("open", "A", "p1"), s("other", "B", "p2")], "B", "p2");
    expect(split.matching?.id).toBe("other");
    expect(split.others.map((row) => row.id)).toEqual(["open"]);
  });

  it("keeps leftover open sessions in others so they can be closed together", () => {
    const split = splitOpenSessions(
      [s("a", "A", "p1"), s("c", "C", "p3")],
      "B",
      "p2",
    );
    expect(split.matching).toBeNull();
    expect(split.others.map((row) => row.id)).toEqual(["a", "c"]);
  });

  it("does not conflict when the only open session is this workout", () => {
    const split = splitOpenSessions([s("open", "A", "p1")], "A", "p1");
    expect(split.matching?.id).toBe("open");
    expect(split.others).toEqual([]);
  });
});
