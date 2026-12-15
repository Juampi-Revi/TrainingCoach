import { groupLabel } from "@/lib/constants";
import { isSessionExerciseExtra } from "@/lib/workout-labels";
import type { SessionDetail, SessionExercise } from "@regen/types";

export function nextSupersetIndex(
  exercises: Array<{ supersetGroup: string | null; block?: { id: string } | null }>,
  index: number,
): number | null {
  const current = exercises[index];
  if (!current?.supersetGroup) return null;
  const next = exercises[index + 1];
  if (!next || next.supersetGroup !== current.supersetGroup) return null;
  if (current.block?.id && next.block?.id && current.block.id !== next.block.id) return null;
  return index + 1;
}

export function isExerciseLogged(exercise: SessionExercise): boolean {
  if (exercise.block?.type === "warmup" || exercise.block?.type === "cooldown") return true;
  if (exercise.block?.type === "intervals") return exercise.sets.length > 0;
  if (exercise.target?.durationSeconds && !exercise.target.sets) return exercise.sets.length > 0;
  return exercise.sets.length >= (exercise.target?.sets ?? 3);
}

export function canFinishSessionAfterBlock(session: SessionDetail, blockId: string): boolean {
  const { requiredExercises } = sessionWorkSplit(session);
  if (requiredExercises.length === 0) return false;
  return requiredExercises.every((exercise) => exercise.block?.id === blockId || isExerciseLogged(exercise));
}

export function wouldCompleteAfterLogging(
  session: SessionDetail,
  exerciseId: string,
  nextSetCount: number,
): boolean {
  const projected: SessionDetail = {
    ...session,
    exercises: session.exercises.map((exercise) => {
      if (exercise.id !== exerciseId) return exercise;
      const count = Math.max(exercise.sets.length, nextSetCount);
      if (count <= exercise.sets.length) return exercise;
      return {
        ...exercise,
        sets: [
          ...exercise.sets,
          ...Array.from({ length: count - exercise.sets.length }, (_, index) => ({
            id: `pending-${exercise.id}-${index}`,
            setNumber: exercise.sets.length + index + 1,
            reps: null,
            durationSeconds: null,
            weight: null,
            rpe: null,
            rir: null,
            notes: null,
          })),
        ],
      };
    }),
  };
  const { requiredExercises, completedExs } = sessionWorkSplit(projected);
  return requiredExercises.length > 0 && completedExs === requiredExercises.length;
}

export function sessionWorkSplit(session: SessionDetail) {
  const warmupExercises = session.exercises.filter((e) => e.block?.type === "warmup");
  const workExercises = session.exercises.filter((e) => e.block?.type !== "warmup");
  const requiredExercises = workExercises.filter((e) => !isSessionExerciseExtra(e));
  const completedExs = requiredExercises.filter(isExerciseLogged).length;
  const extraBlockCount = (session.blocks ?? []).filter((block) => block.isExtra).length;
  const extraGroupCount = Array.from(
    new Set(
      workExercises
        .filter((item) => item.supersetGroup && item.target?.groupIsExtra)
        .map((item) => `${item.block?.id ?? "block"}:${item.supersetGroup}`),
    ),
  ).length;
  return { warmupExercises, workExercises, requiredExercises, completedExs, extraBlockCount, extraGroupCount };
}

export function exerciseSubtitle(ex: SessionExercise | undefined, workExercises: SessionExercise[]): string | undefined {
  if (!ex) return undefined;
  const groupSizes = workExercises.reduce<Record<string, number>>((acc, e) => {
    if (e.supersetGroup) acc[e.supersetGroup] = (acc[e.supersetGroup] ?? 0) + 1;
    return acc;
  }, {});
  const parts: string[] = [];
  const isInterval = ex.block?.type === "intervals";
  if (ex.supersetGroup) parts.push(`${ex.supersetGroup} · ${groupLabel(groupSizes[ex.supersetGroup] ?? 1).toUpperCase()}`);
  if (ex.target?.sets && !isInterval) parts.push(`${ex.target.sets} series`);
  if (ex.target?.intensityType && ex.target?.intensityTarget) {
    parts.push(`${ex.target.intensityType.toUpperCase()} ${ex.target.intensityTarget}`);
  }
  return parts.length ? parts.join(" · ") : undefined;
}
