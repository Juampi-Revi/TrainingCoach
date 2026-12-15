import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/api-auth";
import { ok, unauthorized, err, forbidden, withHandler } from "@/lib/api-response";
import { progressExercise } from "@/lib/training/session-prescription";
import { expireStaleInProgressSessions } from "@/lib/training/stale-sessions.service";
import { startClientWorkoutSession } from "@/lib/training/start-session";
import { resolveSessionStatus, summarizeSessionProgress } from "@/lib/training/session-status";

// GET /api/v1/client/sessions — history list
export async function GET(req: NextRequest) {
  return withHandler(async () => {
    const auth = requireRole(req, "client");
    if (!auth.ok) return unauthorized(auth.message);

    await expireStaleInProgressSessions(auth.user.sub);

    const { searchParams } = req.nextUrl;
    const limit = Math.min(50, parseInt(searchParams.get("limit") ?? "20"));
    const cursor = searchParams.get("cursor") ?? undefined;

    const sessions = await prisma.workoutSession.findMany({
      where: {
        clientUserId: auth.user.sub,
        status: { not: "discarded" },
        ...(cursor ? { id: { lt: cursor } } : {}),
      },
      orderBy: { performedAt: "desc" },
      take: limit,
      select: {
        id: true,
        status: true,
        performedAt: true,
        completedAt: true,
        energyRating: true,
        sessionNotes: true,
        workoutTemplate: { select: { id: true, title: true, tags: true } },
        exercises: {
          select: {
            prescription: true,
            sets: { select: { reps: true, weight: true } },
            workoutExercise: { select: { targetSets: true, workoutBlock: { select: { type: true } } } },
          },
        },
      },
    });

    const items = sessions.map((s) => {
      const summary = summarizeSessionProgress(s.exercises.map((ex) => progressExercise(ex)));
      return {
        id: s.id,
        status: resolveSessionStatus(s.status, summary),
        performedAt: s.performedAt,
        completedAt: s.completedAt,
        energyRating: s.energyRating,
        sessionNotes: s.sessionNotes,
        workoutTemplate: s.workoutTemplate,
        setsCount: summary.setsCount,
        targetSetsCount: summary.targetSetsCount,
      };
    });

    return ok({ items, nextCursor: sessions.length === limit ? sessions[sessions.length - 1].id : null });
  });
}

// POST /api/v1/client/sessions — create + start a session
export async function POST(req: NextRequest) {
  return withHandler(async () => {
    const auth = requireRole(req, "client");
    if (!auth.ok) return unauthorized(auth.message);

    const body = await req.json().catch(() => null);
    const {
      workoutTemplateId,
      planWeekWorkoutId,
      performedAt,
      completedAt,
      status,
      sessionNotes,
      replaceOpenSession,
    } = (body ?? {}) as {
      workoutTemplateId?: unknown;
      planWeekWorkoutId?: unknown;
      performedAt?: unknown;
      completedAt?: unknown;
      status?: unknown;
      sessionNotes?: unknown;
      replaceOpenSession?: unknown;
    };

    const workoutTemplateIdStr = typeof workoutTemplateId === "string" ? workoutTemplateId : null;
    const planWeekWorkoutIdStr = typeof planWeekWorkoutId === "string" ? planWeekWorkoutId : null;
    const statusStr = typeof status === "string" ? status : null;
    const sessionNotesStr = typeof sessionNotes === "string" ? sessionNotes : null;

    const performedAtDate =
      performedAt === undefined
        ? null
        : typeof performedAt === "string"
          ? (() => {
              const d = new Date(performedAt);
              return Number.isFinite(d.getTime()) ? d : null;
            })()
          : null;

    const completedAtDate =
      completedAt === undefined
        ? undefined
        : completedAt === null
          ? null
          : typeof completedAt === "string"
            ? (() => {
                const d = new Date(completedAt);
                return Number.isFinite(d.getTime()) ? d : null;
              })()
            : null;

    if (!workoutTemplateIdStr) {
      if (performedAtDate === null) return err("performedAt inválido", 400);
      if (completedAt !== undefined && completedAtDate === null) return err("completedAt inválido", 400);
      if (performedAtDate && completedAtDate && completedAtDate.getTime() < performedAtDate.getTime()) {
        return err("completedAt no puede ser anterior a performedAt", 400);
      }

      const statusVal =
        statusStr === "in_progress" || statusStr === "completed" || statusStr === "discarded"
          ? statusStr
          : completedAtDate
            ? "completed"
            : "completed";

      const session = await prisma.workoutSession.create({
        data: {
          clientUserId: auth.user.sub,
          workoutTemplateId: null,
          performedAt: performedAtDate ?? new Date(),
          completedAt: completedAtDate === undefined ? null : completedAtDate,
          status: statusVal,
          sessionNotes: sessionNotesStr,
        },
        select: { id: true },
      });

      return ok({ id: session.id, created: true }, 201);
    }

    const replace =
      replaceOpenSession === "close" || replaceOpenSession === "discard" ? replaceOpenSession : null;
    const result = await startClientWorkoutSession(auth.user.sub, {
      workoutTemplateId: workoutTemplateIdStr,
      planWeekWorkoutId: planWeekWorkoutIdStr,
      replaceOpenSession: replace,
    });

    if (result.type === "plan_changed") return err("Tu coach actualizó el plan", 409);
    if (result.type === "forbidden") return forbidden("Workout not in your plan");
    if (result.type === "not_found") return err("Workout template not found", 404);
    if (result.type === "open_session") {
      return err("Ya hay un entrenamiento en curso", 409, "open_session", result.openSession);
    }
    if (result.type === "reuse") return ok({ id: result.id, created: false }, 200);
    return ok({ id: result.id, created: true }, 201);
  });
}
