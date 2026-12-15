import type { Prisma } from "@prisma/client";
import type { OpenSessionConflict, ReplaceOpenSession } from "@regen/types";
import { prisma } from "@/lib/prisma";
import { buildPrescription, progressExercise } from "@/lib/training/session-prescription";
import { expireStaleInProgressSessions } from "./stale-sessions.service";
import { resolveStartPlanWorkout } from "./session.service";
import { staleSessionCloseStatus, summarizeSessionProgress } from "./session-status";

const OPEN_SELECT = {
  id: true,
  workoutTemplateId: true,
  planWeekWorkoutId: true,
  workoutTemplate: { select: { title: true } },
  exercises: {
    select: {
      prescription: true,
      _count: { select: { sets: true } },
      workoutExercise: { select: { targetSets: true, workoutBlock: { select: { type: true } } } },
    },
  },
} as const;

export type OpenSessionRow = {
  id: string;
  workoutTemplateId: string | null;
  planWeekWorkoutId: string | null;
};

export function isReusableOpenSession(
  session: OpenSessionRow,
  workoutTemplateId: string,
  planWeekWorkoutId: string | null,
): boolean {
  if (session.workoutTemplateId !== workoutTemplateId) return false;
  if (session.planWeekWorkoutId == null) return true;
  return planWeekWorkoutId != null && session.planWeekWorkoutId === planWeekWorkoutId;
}

export function splitOpenSessions<T extends OpenSessionRow>(
  open: T[],
  workoutTemplateId: string,
  planWeekWorkoutId: string | null,
): { matching: T | null; others: T[] } {
  const matching = open.find((session) => isReusableOpenSession(session, workoutTemplateId, planWeekWorkoutId)) ?? null;
  return {
    matching,
    others: open.filter((session) => session.id !== matching?.id),
  };
}

export function toOpenSessionConflict(session: {
  id: string;
  workoutTemplate: { title: string } | null;
  exercises: Parameters<typeof progressExercise>[0][];
}): OpenSessionConflict {
  const summary = summarizeSessionProgress(session.exercises.map((exercise) => progressExercise(exercise)));
  return {
    id: session.id,
    title: session.workoutTemplate?.title ?? "Entrenamiento",
    setsCount: summary.setsCount,
    targetSetsCount: summary.targetSetsCount,
  };
}

export type StartClientWorkoutResult =
  | { type: "reuse"; id: string }
  | { type: "created"; id: string }
  | { type: "plan_changed" }
  | { type: "forbidden" }
  | { type: "not_found" }
  | { type: "open_session"; openSession: OpenSessionConflict };

async function closeOpenSessions(
  clientUserId: string,
  action: ReplaceOpenSession,
  exceptId: string | null,
  now = new Date(),
) {
  const open = await prisma.workoutSession.findMany({
    where: {
      clientUserId,
      status: "in_progress",
      ...(exceptId ? { id: { not: exceptId } } : {}),
    },
    select: {
      id: true,
      exercises: OPEN_SELECT.exercises,
    },
  });
  if (open.length === 0) return;

  await prisma.$transaction(
    open.map((session) => {
      const summary = summarizeSessionProgress(session.exercises.map((exercise) => progressExercise(exercise)));
      const status = action === "discard" ? "discarded" : staleSessionCloseStatus(summary);
      return prisma.workoutSession.update({
        where: { id: session.id },
        data: {
          status,
          completedAt: status === "discarded" ? null : now,
        },
      });
    }),
  );
}

export async function startClientWorkoutSession(
  clientUserId: string,
  input: {
    workoutTemplateId: string;
    planWeekWorkoutId: string | null;
    replaceOpenSession: ReplaceOpenSession | null;
  },
): Promise<StartClientWorkoutResult> {
  await expireStaleInProgressSessions(clientUserId);
  const linked = await resolveStartPlanWorkout(clientUserId, input.workoutTemplateId, input.planWeekWorkoutId);
  if (linked.planChanged) return { type: "plan_changed" };
  const resolvedPwwId = linked.pwwId;

  if (!resolvedPwwId) {
    const authorized = await prisma.planAssignment.findFirst({
      where: {
        clientUserId,
        OR: [{ status: "active" }, { status: "paused" }],
        plan: {
          OR: [
            { weeks: { some: { workoutTemplates: { some: { id: input.workoutTemplateId } } } } },
            { weeks: { some: { workouts: { some: { workoutTemplateId: input.workoutTemplateId } } } } },
            { workouts: { some: { workoutTemplateId: input.workoutTemplateId } } },
          ],
        },
      },
      select: { id: true },
    });
    if (!authorized) return { type: "forbidden" };
  }

  const template = await prisma.workoutTemplate.findUnique({
    where: { id: input.workoutTemplateId },
    include: {
      workoutExercises: {
        orderBy: { sortOrder: "asc" },
        include: {
          workoutBlock: { include: { steps: { orderBy: { sortOrder: "asc" } }, _count: { select: { exercises: true } } } },
          alternatives: {
            orderBy: { priority: "asc" },
            include: { alternativeExercise: { select: { id: true, name: true, primaryMuscle: true, equipment: true } } },
          },
        },
      },
    },
  });
  if (!template) return { type: "not_found" };

  const open = await prisma.workoutSession.findMany({
    where: { clientUserId, status: "in_progress" },
    orderBy: { updatedAt: "desc" },
    select: OPEN_SELECT,
  });
  const { matching, others } = splitOpenSessions(open, input.workoutTemplateId, resolvedPwwId);

  const conflicting =
    others.find((session) => toOpenSessionConflict(session).setsCount > 0) ?? others[0];
  if (conflicting) {
    if (!input.replaceOpenSession) {
      return { type: "open_session", openSession: toOpenSessionConflict(conflicting) };
    }
    await closeOpenSessions(clientUserId, input.replaceOpenSession, matching?.id ?? null);
  }

  if (matching) {
    if (resolvedPwwId && matching.planWeekWorkoutId !== resolvedPwwId) {
      await prisma.workoutSession.update({
        where: { id: matching.id },
        data: { planWeekWorkoutId: resolvedPwwId },
      });
    }
    return { type: "reuse", id: matching.id };
  }

  const session = await prisma.workoutSession.create({
    data: {
      clientUserId,
      workoutTemplateId: input.workoutTemplateId,
      planWeekWorkoutId: resolvedPwwId,
      performedAt: new Date(),
      status: "in_progress",
      exercises: {
        create: template.workoutExercises.map((we, idx) => ({
          workoutExerciseId: we.id,
          plannedExerciseId: we.exerciseId,
          performedExerciseId: we.exerciseId,
          sortOrder: idx,
          prescription: buildPrescription(we) as unknown as Prisma.InputJsonValue,
        })),
      },
    },
    select: { id: true },
  });

  return { type: "created", id: session.id };
}
