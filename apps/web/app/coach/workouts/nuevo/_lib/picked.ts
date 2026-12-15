import {
  DEFAULT_EXTRA_SECONDS,
  DEFAULT_REPS,
  DEFAULT_REST_SECONDS,
  DEFAULT_SETS,
} from "./wizard-title";
import type { CatalogExercise, PickedExercise } from "./wizard-types";

export function toWorkPick(exercise: CatalogExercise): PickedExercise {
  return {
    id: exercise.id,
    name: exercise.name,
    primaryMuscle: exercise.primaryMuscle,
    equipment: exercise.equipment,
    thumbnailUrl: exercise.thumbnailUrl,
    source: exercise.source,
    sourceId: exercise.sourceId,
    targetSets: DEFAULT_SETS,
    targetReps: DEFAULT_REPS,
    restSeconds: DEFAULT_REST_SECONDS,
  };
}

export function toExtraPick(exercise: CatalogExercise): PickedExercise {
  return {
    ...toWorkPick(exercise),
    targetSets: 1,
    targetReps: "",
    restSeconds: 0,
    durationSeconds: DEFAULT_EXTRA_SECONDS,
  };
}

export function togglePick(list: PickedExercise[], exercise: CatalogExercise, extra: boolean): PickedExercise[] {
  if (list.some((item) => item.id === exercise.id)) {
    return list.filter((item) => item.id !== exercise.id);
  }
  return [...list, extra ? toExtraPick(exercise) : toWorkPick(exercise)];
}

export function toggleIntervalPick(list: PickedExercise[], exercise: CatalogExercise, max = 2): PickedExercise[] {
  if (list.some((item) => item.id === exercise.id)) {
    return list.filter((item) => item.id !== exercise.id);
  }
  if (list.length >= max) return list;
  return [...list, { ...toWorkPick(exercise), targetSets: 1, targetReps: "", restSeconds: 0 }];
}
