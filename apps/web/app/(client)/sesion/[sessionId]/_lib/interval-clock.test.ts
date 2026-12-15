import { describe, expect, it } from "vitest";
import {
  advanceIntervalClock,
  exerciseAtRound,
  intervalClockConfig,
  intervalNextHint,
  intervalNowName,
} from "./interval-clock";
import type { SessionExercise } from "@regen/types";

const emptyLabels = { role: null, effort: null, execution: null };

function ex(name: string, durationSeconds?: number): SessionExercise {
  return {
    id: name,
    sortOrder: 0,
    supersetGroup: null,
    block: null,
    exercise: {
      id: name,
      name,
      primaryMuscle: null,
      equipment: null,
      thumbnailUrl: null,
    },
    media: [],
    alternatives: [],
    target: durationSeconds
      ? { sets: null, reps: null, durationSeconds, labels: emptyLabels, intensityType: null, intensityTarget: null, restSeconds: null, notes: null, groupNote: null, groupIsExtra: false, groupLabels: emptyLabels }
      : null,
    sets: [],
  };
}

const baseBlock = {
  intervalType: "tabata" as const,
  workSeconds: 20,
  restSeconds: 10,
  rounds: 8,
  setCount: null,
  totalDurationSeconds: null,
};

describe("intervalClockConfig", () => {
  it("uses work/rest/rounds for tabata", () => {
    expect(intervalClockConfig(baseBlock, [])).toEqual({ workSeconds: 20, restSeconds: 10, rounds: 8 });
  });

  it("flattens hiit series into rounds", () => {
    expect(
      intervalClockConfig({ ...baseBlock, intervalType: "hiit", workSeconds: 30, restSeconds: 30, rounds: 10, setCount: 3 }, []),
    ).toEqual({ workSeconds: 30, restSeconds: 30, rounds: 30 });
  });

  it("turns seed emom into work/rest inside the minute", () => {
    expect(
      intervalClockConfig(
        { intervalType: "emom", workSeconds: null, restSeconds: null, rounds: 8, setCount: null, totalDurationSeconds: null },
        [{ target: { durationSeconds: 40 } }],
      ),
    ).toEqual({ workSeconds: 40, restSeconds: 20, rounds: 8 });
  });

  it("fills the minute when emom has no duration", () => {
    expect(
      intervalClockConfig(
        { intervalType: "emom", workSeconds: null, restSeconds: null, rounds: 8, setCount: null, totalDurationSeconds: null },
        [],
      ),
    ).toEqual({ workSeconds: 60, restSeconds: 0, rounds: 8 });
  });
});

describe("interval clock copy", () => {
  const burpee = ex("Burpees");
  const climber = ex("Mountain climbers");
  const config = { workSeconds: 20, restSeconds: 10, rounds: 8 };

  it("rotates two exercises", () => {
    expect(exerciseAtRound([burpee, climber], 1)?.exercise.name).toBe("Burpees");
    expect(exerciseAtRound([burpee, climber], 2)?.exercise.name).toBe("Mountain climbers");
    expect(exerciseAtRound([burpee, climber], 3)?.exercise.name).toBe("Burpees");
  });

  it("keeps the next exercise name during rest", () => {
    expect(intervalNowName("work", 1, [burpee, climber])).toBe("Burpees");
    expect(intervalNowName("rest", 1, [burpee, climber])).toBe("Mountain climbers");
  });

  it("says rest duration while working", () => {
    expect(intervalNextHint("work", 1, config, [burpee])).toBe("Descanso 10s");
    expect(intervalNextHint("rest", 1, config, [burpee, climber])).toBe("Mountain climbers");
    expect(intervalNextHint("work", 8, config, [burpee])).toBe("Último esfuerzo");
  });
});

describe("advanceIntervalClock", () => {
  const config = { workSeconds: 20, restSeconds: 10, rounds: 8 };

  it("goes prep → work → rest → work, and finishes after last work", () => {
    expect(advanceIntervalClock("prep", 1, config)).toMatchObject({ phase: "work", round: 1, seconds: 20 });
    expect(advanceIntervalClock("work", 1, config)).toMatchObject({ phase: "rest", round: 1, saveRound: 1 });
    expect(advanceIntervalClock("rest", 1, config)).toMatchObject({ phase: "work", round: 2, seconds: 20 });
    expect(advanceIntervalClock("work", 8, config)).toMatchObject({ done: true, saveRound: 8 });
  });
});
