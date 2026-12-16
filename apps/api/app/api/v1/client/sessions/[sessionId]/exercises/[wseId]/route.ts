import { NextRequest } from "next/server";
import { requireRole } from "@/lib/api-auth";
import { ok, unauthorized, notFound, err, withHandler } from "@/lib/api-response";
import { applySessionExerciseSwap } from "@/lib/training/exercise-swap.service";

type Ctx = { params: Promise<{ sessionId: string; wseId: string }> };

function readSwapBody(body: unknown): {
  swapExerciseId?: string;
  swapName?: string;
  gym?: string;
  swapReason?: string;
} {
  if (!body || typeof body !== "object") return {};
  const rec = body as Record<string, unknown>;
  return {
    swapExerciseId: typeof rec.swapExerciseId === "string" ? rec.swapExerciseId : undefined,
    swapName: typeof rec.swapName === "string" ? rec.swapName : undefined,
    gym: typeof rec.gym === "string" ? rec.gym : undefined,
    swapReason: typeof rec.swapReason === "string" ? rec.swapReason : undefined,
  };
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  return withHandler(async () => {
    const auth = requireRole(req, "client");
    if (!auth.ok) return unauthorized(auth.message);

    const { sessionId, wseId } = await params;
    const body = readSwapBody(await req.json().catch(() => ({})));
    if (!body.swapExerciseId && !body.swapName?.trim()) {
      return err("Elegí un reemplazo", 400);
    }

    const result = await applySessionExerciseSwap({
      clientUserId: auth.user.sub,
      sessionId,
      wseId,
      ...body,
    });
    if (!result.ok) {
      if (result.status === 404) return notFound(result.error);
      return err(result.error, result.status);
    }
    return ok({ id: result.id, exercise: result.exercise });
  });
}
