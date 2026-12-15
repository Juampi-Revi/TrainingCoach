import { describe, expect, it } from "vitest";
import { nextWorkoutMessage, pickHeroWorkout, splitWeekWorkouts, weekIsFullyDone } from "./week-helpers";

function w(title: string, status: string | null) {
  return { title, session: status ? { id: title, status } : null };
}

describe("pickHeroWorkout", () => {
  it("prefers in-progress, then untouched, then partial — never a completed week", () => {
    expect(pickHeroWorkout([w("A", "completed"), w("B", "partial"), w("C", null)])?.title).toBe("C");
    expect(pickHeroWorkout([w("A", "completed"), w("B", "in_progress"), w("C", null)])?.title).toBe("B");
    expect(pickHeroWorkout([w("A", "completed"), w("B", "partial")])?.title).toBe("B");
    expect(pickHeroWorkout([w("A", "completed"), w("B", "completed")])).toBeNull();
  });
});

describe("weekIsFullyDone", () => {
  it("is false when anything is partial or pending", () => {
    expect(weekIsFullyDone([w("A", "completed"), w("B", "partial")])).toBe(false);
    expect(weekIsFullyDone([w("A", "completed"), w("B", "completed")])).toBe(true);
  });
});

describe("splitWeekWorkouts", () => {
  it("does not hide pending behind the hero", () => {
    const split = splitWeekWorkouts([
      w("Hoy", null),
      w("Manana", null),
      w("Hecha", "completed"),
    ]);
    expect(split.hero?.title).toBe("Hoy");
    expect(split.pending.map((x) => x.title)).toEqual(["Manana"]);
    expect(split.completed.map((x) => x.title)).toEqual(["Hecha"]);
  });
});

describe("nextWorkoutMessage", () => {
  it("does not say the week is done if something is still open", () => {
    expect(nextWorkoutMessage([], [{ title: "Día A" }], [{ title: "Día B" }])).toBe("Seguí: Día A");
    expect(nextWorkoutMessage([], [], [{ title: "Día B" }])).toBe("Semana completada — descansá hasta la próxima");
    expect(nextWorkoutMessage([], [{ title: "Día B" }], [{ title: "Hecha" }], { title: "Día A" })).toBe("También: Día B");
    expect(nextWorkoutMessage([], [], [{ title: "Hecha" }], { title: "Día A" })).toBe("Ahora: Día A");
  });
});
