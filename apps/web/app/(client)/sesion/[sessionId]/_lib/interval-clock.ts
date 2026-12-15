import type { SessionExercise, WorkoutBlockSummary } from "@regen/types";

export const INTERVAL_PREP_SECONDS = 5;

export type IntervalClockPhase = "prep" | "work" | "rest";

export type IntervalClockConfig = {
  workSeconds: number;
  restSeconds: number;
  rounds: number;
};

type BlockInput = Pick<
  WorkoutBlockSummary,
  "intervalType" | "workSeconds" | "restSeconds" | "rounds" | "setCount" | "totalDurationSeconds"
>;

type ExerciseInput = {
  target?: { durationSeconds?: number | null } | null;
};

export function intervalClockConfig(block: BlockInput, exercises: ExerciseInput[]): IntervalClockConfig {
  const setCount = Math.max(1, block.setCount ?? 1);
  const rounds = Math.max(1, (block.rounds ?? 8) * setCount);

  if (block.intervalType === "emom") {
    const minute =
      block.totalDurationSeconds && block.rounds
        ? Math.max(1, Math.floor(block.totalDurationSeconds / block.rounds))
        : 60;
    const fromExercise = exercises[0]?.target?.durationSeconds ?? null;
    const rawWork = block.workSeconds ?? fromExercise ?? minute;
    const workSeconds = Math.max(1, Math.min(rawWork, minute));
    return { workSeconds, restSeconds: Math.max(0, minute - workSeconds), rounds: block.rounds ?? rounds };
  }

  return {
    workSeconds: Math.max(1, block.workSeconds ?? 20),
    restSeconds: Math.max(0, block.restSeconds ?? 10),
    rounds,
  };
}

export function exerciseAtRound<T>(exercises: T[], round: number): T | null {
  if (exercises.length === 0) return null;
  if (exercises.length === 1) return exercises[0];
  const index = Math.max(0, round - 1) % exercises.length;
  return exercises[index] ?? exercises[0];
}

export function intervalNowName(
  phase: IntervalClockPhase,
  round: number,
  exercises: SessionExercise[],
): string {
  const workRound = phase === "rest" ? round + 1 : Math.max(1, round);
  const ex = exerciseAtRound(exercises, workRound);
  return ex?.exercise.name ?? "Intervalo";
}

export function intervalNextHint(
  phase: IntervalClockPhase,
  round: number,
  config: IntervalClockConfig,
  exercises: SessionExercise[],
): string {
  if (phase === "prep") {
    const first = exerciseAtRound(exercises, 1);
    return first ? `Primero: ${first.exercise.name}` : "Arranca el trabajo";
  }
  if (phase === "work") {
    if (round >= config.rounds) return "Último esfuerzo";
    if (config.restSeconds <= 0) {
      const next = exerciseAtRound(exercises, round + 1);
      return next ? `Sigue: ${next.exercise.name}` : "Siguiente ronda";
    }
    return `Descanso ${config.restSeconds}s`;
  }
  if (round >= config.rounds) return "Listo después de esto";
  const next = exerciseAtRound(exercises, round + 1);
  return next ? next.exercise.name : "Siguiente ronda";
}

export function phaseDuration(phase: IntervalClockPhase, config: IntervalClockConfig): number {
  if (phase === "prep") return INTERVAL_PREP_SECONDS;
  if (phase === "work") return config.workSeconds;
  return Math.max(1, config.restSeconds);
}

export type IntervalAdvance =
  | { phase: "work"; round: number; seconds: number; saveRound?: number; done?: false }
  | { phase: "rest"; round: number; seconds: number; saveRound: number; done?: false }
  | { phase: "work"; round: number; seconds: number; saveRound: number; done: true };

export function advanceIntervalClock(
  phase: IntervalClockPhase,
  round: number,
  config: IntervalClockConfig,
): IntervalAdvance {
  if (phase === "prep") return { phase: "work", round: 1, seconds: config.workSeconds };
  if (phase === "work") {
    if (round >= config.rounds) {
      return { phase: "work", round, seconds: 0, saveRound: round, done: true };
    }
    if (config.restSeconds > 0) {
      return { phase: "rest", round, seconds: config.restSeconds, saveRound: round };
    }
    return { phase: "work", round: round + 1, seconds: config.workSeconds, saveRound: round };
  }
  return { phase: "work", round: round + 1, seconds: config.workSeconds };
}
