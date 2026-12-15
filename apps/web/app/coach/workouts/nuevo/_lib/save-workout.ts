import type { IntervalType } from "@regen/types";
import type { ExtraBlockKind, PickedExercise, WizardApi } from "./wizard-types";

const EXTRA_META: Record<ExtraBlockKind, { type: ExtraBlockKind; label: string }> = {
  warmup: { type: "warmup", label: "Calentamiento" },
  cooldown: { type: "cooldown", label: "Estiramiento" },
};

async function addBlockExercises(
  api: WizardApi,
  templateId: string,
  blockId: string,
  exercises: PickedExercise[],
) {
  for (const exercise of exercises) {
    await api.post(`/coach/workouts/${templateId}/exercises`, {
      exerciseId: exercise.id,
      workoutBlockId: blockId,
      targetSets: exercise.targetSets,
      targetReps: exercise.targetReps || null,
      restSeconds: exercise.restSeconds || null,
      durationSeconds: exercise.durationSeconds ?? null,
    });
  }
}

export async function saveIntervalWorkout(
  api: WizardApi,
  input: {
    title: string;
    workSeconds: number;
    restSeconds: number;
    rounds: number;
    intervalType: IntervalType;
    exercises: PickedExercise[];
  },
): Promise<{ id: string }> {
  const title = input.title.trim() || `${input.workSeconds}/${input.restSeconds} × ${input.rounds}`;
  const template = await api.post<{ id: string }>("/coach/workouts", {
    title,
    type: "intervals",
  });
  const work = await api.post<{ id: string }>(`/coach/workouts/${template.id}/blocks`, {
    type: "intervals",
    intervalType: input.intervalType,
    label: `${input.workSeconds}/${input.restSeconds}`,
    workSeconds: input.workSeconds,
    restSeconds: input.restSeconds,
    rounds: input.rounds,
    setCount: 1,
    intervalExerciseStrategy: input.exercises.length > 1 ? "rotate_per_round" : "repeat_single",
  });
  await addBlockExercises(
    api,
    template.id,
    work.id,
    input.exercises.map((exercise) => ({ ...exercise, durationSeconds: input.workSeconds })),
  );
  return template;
}

export async function saveStrengthWorkout(
  api: WizardApi,
  input: {
    title: string;
    muscles: string[];
    exercises: PickedExercise[];
    warmup: PickedExercise[];
    cooldown: PickedExercise[];
  },
): Promise<{ id: string }> {
  const title = input.title.trim() || "Entrenamiento de fuerza";
  const template = await api.post<{ id: string }>("/coach/workouts", {
    title,
    type: "strength",
    tags: input.muscles,
  });

  if (input.warmup.length > 0) {
    const warmup = await api.post<{ id: string }>(`/coach/workouts/${template.id}/blocks`, EXTRA_META.warmup);
    await addBlockExercises(api, template.id, warmup.id, input.warmup);
  }

  const work = await api.post<{ id: string }>(`/coach/workouts/${template.id}/blocks`, {
    type: "strength",
    label: "Fuerza",
  });
  await addBlockExercises(api, template.id, work.id, input.exercises);

  if (input.cooldown.length > 0) {
    const cooldown = await api.post<{ id: string }>(`/coach/workouts/${template.id}/blocks`, EXTRA_META.cooldown);
    await addBlockExercises(api, template.id, cooldown.id, input.cooldown);
  }

  return template;
}

export async function placeWorkoutOnPlan(
  api: WizardApi,
  input: { planId: string; weekNumber: number; sortOrder: number; workoutTemplateId: string },
) {
  await api.put(`/coach/plans/${input.planId}/cell`, {
    weekNumber: input.weekNumber,
    sortOrder: input.sortOrder,
    workoutTemplateId: input.workoutTemplateId,
  });
}
