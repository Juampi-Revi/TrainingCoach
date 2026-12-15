import { describe, expect, it } from "vitest";
import type { SessionDetail, SessionExercise } from "@regen/types";
import { canFinishSessionAfterBlock, isExerciseLogged, wouldCompleteAfterLogging } from "./session-view";

function exercise(args: {
  id?: string;
  blockId?: string;
  type?: "warmup" | "strength" | "intervals" | "cardio" | "cooldown";
  setCount?: number;
  targetSets?: number | null;
}): SessionExercise {
  const emptyLabels = { role: null, effort: null, execution: null };
  return {
    id: args.id ?? "e1",
    sortOrder: 0,
    supersetGroup: null,
    block: { id: args.blockId ?? "b1", type: args.type ?? "strength" } as SessionExercise["block"],
    exercise: { id: "x", name: "Press", primaryMuscle: null, equipment: null, thumbnailUrl: null },
    media: [],
    alternatives: [],
    target: {
      sets: args.targetSets ?? 3,
      reps: "8",
      durationSeconds: null,
      labels: emptyLabels,
      intensityType: null,
      intensityTarget: null,
      restSeconds: null,
      notes: null,
      groupNote: null,
      groupIsExtra: false,
      groupLabels: emptyLabels,
    },
    sets: Array.from({ length: args.setCount ?? 0 }, (_, i) => ({
      id: `s${i}`,
      setNumber: i + 1,
      reps: 8,
      durationSeconds: null,
      weight: "40",
      rpe: null,
      rir: null,
      notes: null,
    })),
  };
}

describe("isExerciseLogged", () => {
  it("requires logged sets for strength work", () => {
    expect(isExerciseLogged(exercise({ setCount: 2, targetSets: 3 }))).toBe(false);
    expect(isExerciseLogged(exercise({ setCount: 3, targetSets: 3 }))).toBe(true);
  });

  it("counts descanso as done without series", () => {
    expect(isExerciseLogged(exercise({ type: "cooldown", setCount: 0, targetSets: 3 }))).toBe(true);
  });

  it("counts an interval block as logged after any saved round", () => {
    expect(isExerciseLogged(exercise({ type: "intervals", setCount: 0, targetSets: 8 }))).toBe(false);
    expect(isExerciseLogged(exercise({ type: "intervals", setCount: 1, targetSets: 8 }))).toBe(true);
  });
});

describe("canFinishSessionAfterBlock", () => {
  it("is true when the remaining work is this interval block", () => {
    const session = {
      exercises: [
        exercise({ id: "hiit", blockId: "clock", type: "intervals", setCount: 0 }),
        exercise({ id: "stretch", blockId: "cd", type: "cooldown", setCount: 0 }),
      ],
    } as SessionDetail;
    expect(canFinishSessionAfterBlock(session, "clock")).toBe(true);
  });

  it("is false when another strength exercise is still open", () => {
    const session = {
      exercises: [
        exercise({ id: "hiit", blockId: "clock", type: "intervals", setCount: 0 }),
        exercise({ id: "squat", blockId: "lift", type: "strength", setCount: 0, targetSets: 3 }),
      ],
    } as SessionDetail;
    expect(canFinishSessionAfterBlock(session, "clock")).toBe(false);
  });
});

describe("wouldCompleteAfterLogging", () => {
  it("is true when this save finishes the last required exercise", () => {
    const session = {
      exercises: [
        exercise({ id: "squat", type: "strength", setCount: 3, targetSets: 3 }),
        exercise({ id: "rdl", type: "strength", setCount: 2, targetSets: 3 }),
      ],
    } as SessionDetail;
    expect(wouldCompleteAfterLogging(session, "rdl", 3)).toBe(true);
    expect(wouldCompleteAfterLogging(session, "rdl", 2)).toBe(false);
  });

  it("ignores cooldown that has no series", () => {
    const session = {
      exercises: [
        exercise({ id: "press", type: "strength", setCount: 2, targetSets: 3 }),
        exercise({ id: "stretch", type: "cooldown", setCount: 0, targetSets: 3 }),
      ],
    } as SessionDetail;
    expect(wouldCompleteAfterLogging(session, "press", 3)).toBe(true);
  });
});
