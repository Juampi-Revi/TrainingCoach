import { prisma } from "@/lib/prisma";
import { notify } from "@/lib/notify";

const BLOCK_TYPES = ["warmup", "strength", "intervals", "cardio", "cooldown"] as const;
const INTERVAL_TYPES = ["tabata", "hiit", "emom", "amrap"] as const;

export async function createWorkoutTemplate(coachUserId: string, data: { title: string; type?: string; sport?: string; description?: string; tags?: string[] }) {
  return prisma.workoutTemplate.create({
    data: {
      coachUserId,
      title: data.title,
      type: data.type ?? "strength",
      sport: data.sport ?? null,
      description: data.description,
      tags: data.tags ?? [],
    },
  });
}

export function getWorkoutTemplateDetail(workoutTemplateId: string, coachUserId: string) {
  return prisma.workoutTemplate.findFirst({
    where: { id: workoutTemplateId, coachUserId },
    include: {
      workoutBlocks: { orderBy: { sortOrder: "asc" } },
    },
  });
}

export async function updateWorkoutTemplate(workoutTemplateId: string, data: { title?: string; type?: string; sport?: string; description?: string; tags?: string[] }) {
  const template = await prisma.workoutTemplate.update({
    where: { id: workoutTemplateId },
    data,
  });

  const assignments = await prisma.planAssignment.findMany({
    where: { plan: { workouts: { some: { workoutTemplateId } } }, status: "active" },
    select: { clientUserId: true },
  });

  for (const a of assignments) {
    notify({
      userId: a.clientUserId,
      type: "workout_updated",
      title: "Entrenamiento actualizado",
      body: `"${template.title}" fue modificado`,
      linkUrl: `/semana/${workoutTemplateId}`,
    });
  }

  return template;
}

export function deleteWorkoutTemplate(workoutTemplateId: string, coachUserId: string) {
  return prisma.workoutTemplate.delete({
    where: { id: workoutTemplateId, coachUserId },
  });
}

export async function createBlock(workoutTemplateId: string, data: {
  type: string;
  label?: string;
  isExtra?: boolean;
  roleLabel?: string | null;
  effortLabel?: string | null;
  executionLabel?: string | null;
  description?: string;
  intervalType?: string;
  prepareSeconds?: number;
  workSeconds?: number;
  restSeconds?: number;
  rounds?: number;
  setCount?: number;
  restBetweenSetsSeconds?: number;
  intervalExerciseStrategy?: string;
  restAfterSeconds?: number;
  targetMinutes?: number;
  targetZone?: string;
}) {
  if (!BLOCK_TYPES.includes(data.type as typeof BLOCK_TYPES[number])) {
    return { error: "Tipo de bloque inválido" };
  }
  if (data.intervalType && !INTERVAL_TYPES.includes(data.intervalType as typeof INTERVAL_TYPES[number])) {
    return { error: "Tipo de intervalo inválido" };
  }

  const maxSort = await prisma.workoutBlock.aggregate({
    where: { workoutTemplateId },
    _max: { sortOrder: true },
  });

  return prisma.workoutBlock.create({
    data: {
      workoutTemplateId,
      sortOrder: (maxSort._max.sortOrder ?? -1) + 1,
      type: data.type,
      label: data.label,
      isExtra: data.isExtra ?? false,
      roleLabel: data.roleLabel ?? null,
      effortLabel: data.effortLabel ?? null,
      executionLabel: data.executionLabel ?? null,
      description: data.description,
      intervalType: data.intervalType,
      prepareSeconds: data.prepareSeconds,
      workSeconds: data.workSeconds,
      restSeconds: data.restSeconds,
      rounds: data.rounds,
      setCount: data.setCount,
      restBetweenSetsSeconds: data.restBetweenSetsSeconds,
      intervalExerciseStrategy: data.intervalExerciseStrategy,
      restAfterSeconds: data.restAfterSeconds,
      targetMinutes: data.targetMinutes,
      targetZone: data.targetZone,
    },
  });
}

export function updateBlock(blockId: string, data: { label?: string; isExtra?: boolean; roleLabel?: string | null; effortLabel?: string | null; executionLabel?: string | null; description?: string; intervalType?: string; prepareSeconds?: number; workSeconds?: number; restSeconds?: number; rounds?: number; setCount?: number; restBetweenSetsSeconds?: number; intervalExerciseStrategy?: string; restAfterSeconds?: number; targetMinutes?: number; targetZone?: string }) {
  return prisma.workoutBlock.update({ where: { id: blockId }, data });
}

export async function deleteBlock(blockId: string) {
  const deleted = await prisma.workoutBlock.delete({ where: { id: blockId } });

  const remaining = await prisma.workoutBlock.findMany({
    where: { workoutTemplateId: deleted.workoutTemplateId },
    orderBy: { sortOrder: "asc" },
  });

  const updates = remaining.map((b: { id: string }, i: number) =>
    prisma.workoutBlock.update({ where: { id: b.id }, data: { sortOrder: i } })
  );
  await prisma.$transaction(updates);

  return deleted;
}

export async function addExerciseToWorkout(workoutTemplateId: string, blockId: string, exerciseId: string, data?: {
  roleLabel?: string | null;
  effortLabel?: string | null;
  executionLabel?: string | null;
  targetSets?: number;
  targetReps?: string;
  durationSeconds?: number;
  restSeconds?: number;
  supersetGroup?: string;
  intensityType?: string;
  intensityTarget?: number;
  notes?: string;
  groupNote?: string | null;
  groupIsExtra?: boolean;
  groupRoleLabel?: string | null;
  groupEffortLabel?: string | null;
  groupExecutionLabel?: string | null;
}) {
  const maxSort = await prisma.workoutExercise.aggregate({
    where: { workoutTemplateId, workoutBlockId: blockId },
    _max: { sortOrder: true },
  });

  return prisma.workoutExercise.create({
    data: {
      workoutTemplateId,
      workoutBlockId: blockId,
      exerciseId,
      sortOrder: (maxSort._max.sortOrder ?? -1) + 1,
      roleLabel: data?.roleLabel ?? null,
      effortLabel: data?.effortLabel ?? null,
      executionLabel: data?.executionLabel ?? null,
      targetSets: data?.targetSets,
      targetReps: data?.targetReps,
      durationSeconds: data?.durationSeconds,
      restSeconds: data?.restSeconds,
      supersetGroup: data?.supersetGroup,
      intensityType: data?.intensityType,
      intensityTarget: data?.intensityTarget,
      notes: data?.notes,
      groupNote: data?.groupNote ?? null,
      groupIsExtra: data?.groupIsExtra ?? false,
      groupRoleLabel: data?.groupRoleLabel ?? null,
      groupEffortLabel: data?.groupEffortLabel ?? null,
      groupExecutionLabel: data?.groupExecutionLabel ?? null,
    },
  });
}

export function updateWorkoutExercise(weId: string, data: { roleLabel?: string | null; effortLabel?: string | null; executionLabel?: string | null; targetSets?: number; targetReps?: string; durationSeconds?: number; restSeconds?: number; supersetGroup?: string; workoutBlockId?: string; intensityType?: string; intensityTarget?: number; notes?: string; groupNote?: string | null; groupIsExtra?: boolean; groupRoleLabel?: string | null; groupEffortLabel?: string | null; groupExecutionLabel?: string | null }) {
  return prisma.workoutExercise.update({ where: { id: weId }, data });
}

export async function deleteWorkoutExercise(weId: string) {
  const deleted = await prisma.workoutExercise.delete({ where: { id: weId } });

  const remaining = await prisma.workoutExercise.findMany({
    where: { workoutTemplateId: deleted.workoutTemplateId, workoutBlockId: deleted.workoutBlockId },
    orderBy: { sortOrder: "asc" },
  });

  const updates = remaining.map((e: { id: string }, i: number) =>
    prisma.workoutExercise.update({ where: { id: e.id }, data: { sortOrder: i } })
  );
  await prisma.$transaction(updates);

  return deleted;
}

export async function addAlternative(weId: string, exerciseId: string, priority: number = 0, note?: string) {
  const count = await prisma.workoutExerciseAlternative.count({ where: { workoutExerciseId: weId } });
  if (count >= 5) return { error: "Máximo 5 alternativas" };
  return prisma.workoutExerciseAlternative.create({
    data: { workoutExerciseId: weId, alternativeExerciseId: exerciseId, priority, note },
  });
}

export function removeAlternative(altId: string) {
  return prisma.workoutExerciseAlternative.delete({ where: { id: altId } });
}

export async function duplicateWorkoutTemplate(args: {
  coachUserId: string;
  workoutTemplateId: string;
  title?: string;
}) {
  const { coachUserId, workoutTemplateId, title } = args;

  return prisma.$transaction(async (tx) => {
    const src = await tx.workoutTemplate.findFirst({
      where: { id: workoutTemplateId, coachUserId },
      include: {
        workoutBlocks: {
          orderBy: { sortOrder: "asc" },
          include: { steps: { orderBy: { sortOrder: "asc" } } },
        },
        workoutExercises: {
          orderBy: { sortOrder: "asc" },
          include: { alternatives: { orderBy: [{ priority: "asc" }, { createdAt: "asc" }] } },
        },
      },
    });
    if (!src) return null;

    const created = await tx.workoutTemplate.create({
      data: {
        coachUserId,
        title: title?.trim() || `${src.title} (copia)`,
        description: src.description,
        tags: src.tags,
        type: src.type,
        sport: src.sport,
      },
      select: { id: true },
    });

    const blockIdMap = new Map<string, string>();
    for (const b of src.workoutBlocks) {
      const nb = await tx.workoutBlock.create({
        data: {
          workoutTemplateId: created.id,
          sortOrder: b.sortOrder,
          type: b.type,
          label: b.label,
          isExtra: b.isExtra,
          roleLabel: b.roleLabel,
          effortLabel: b.effortLabel,
          executionLabel: b.executionLabel,
          description: b.description,
          restAfterSeconds: b.restAfterSeconds,
          intervalType: b.intervalType,
          workSeconds: b.workSeconds,
          restSeconds: b.restSeconds,
          rounds: b.rounds,
          totalDurationSeconds: b.totalDurationSeconds,
          restBetweenExercisesSeconds: b.restBetweenExercisesSeconds,
          targetMinutes: b.targetMinutes,
          targetZone: b.targetZone,
          steps: b.steps.length
            ? {
                create: b.steps.map((step) => ({
                  sortOrder: step.sortOrder,
                  kind: step.kind,
                  label: step.label,
                  instruction: step.instruction,
                  durationSeconds: step.durationSeconds,
                  distanceMeters: step.distanceMeters,
                  targetType: step.targetType,
                  targetLabel: step.targetLabel,
                  targetValueLow: step.targetValueLow,
                  targetValueHigh: step.targetValueHigh,
                  targetUnit: step.targetUnit,
                })),
              }
            : undefined,
        },
        select: { id: true },
      });
      blockIdMap.set(b.id, nb.id);
    }

    const weIdMap = new Map<string, string>();
    for (const we of src.workoutExercises) {
      const newBlockId = blockIdMap.get(we.workoutBlockId) ?? null;
      if (!newBlockId) continue;

      const nwe = await tx.workoutExercise.create({
        data: {
          workoutTemplateId: created.id,
          workoutBlockId: newBlockId,
          exerciseId: we.exerciseId,
          sortOrder: we.sortOrder,
          supersetGroup: we.supersetGroup,
          roleLabel: we.roleLabel,
          effortLabel: we.effortLabel,
          executionLabel: we.executionLabel,
          targetSets: we.targetSets,
          targetReps: we.targetReps,
          durationSeconds: we.durationSeconds,
          targetLoadNote: we.targetLoadNote,
          intensityType: we.intensityType,
          intensityTarget: we.intensityTarget,
          restSeconds: we.restSeconds,
          tempo: we.tempo,
          notes: we.notes,
          groupNote: we.groupNote,
          groupIsExtra: we.groupIsExtra,
          groupRoleLabel: we.groupRoleLabel,
          groupEffortLabel: we.groupEffortLabel,
          groupExecutionLabel: we.groupExecutionLabel,
        },
        select: { id: true },
      });
      weIdMap.set(we.id, nwe.id);
    }

    const altCreates: Array<ReturnType<typeof tx.workoutExerciseAlternative.create>> = [];
    for (const we of src.workoutExercises) {
      const newWeId = weIdMap.get(we.id);
      if (!newWeId) continue;
      for (const alt of we.alternatives) {
        altCreates.push(
          tx.workoutExerciseAlternative.create({
            data: {
              workoutExerciseId: newWeId,
              alternativeExerciseId: alt.alternativeExerciseId,
              priority: alt.priority,
              note: alt.note,
            },
          }),
        );
      }
    }
    if (altCreates.length) await Promise.all(altCreates);

    return created;
  });
}
