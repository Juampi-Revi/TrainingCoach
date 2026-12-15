import { NextRequest } from "next/server";
import { requireRole } from "@/lib/api-auth";
import { ok, unauthorized, notFound, err, withHandler } from "@/lib/api-response";
import { isGymProfile, suggestExerciseSwaps } from "@/lib/training/exercise-swap.service";

type Ctx = { params: Promise<{ sessionId: string; wseId: string }> };

function readGym(body: unknown): string {
  if (typeof body === "object" && body && "gym" in body && typeof body.gym === "string") {
    return body.gym;
  }
  return "";
}

export async function POST(req: NextRequest, { params }: Ctx) {
  return withHandler(async () => {
    const auth = requireRole(req, "client");
    if (!auth.ok) return unauthorized(auth.message);

    const { sessionId, wseId } = await params;
    const gym = readGym(await req.json().catch(() => ({})));
    if (!isGymProfile(gym)) return err("Elegí el equipo que tenés en el gym", 400);

    const result = await suggestExerciseSwaps({
      clientUserId: auth.user.sub,
      sessionId,
      wseId,
      gym,
    });
    if (!result.ok) return notFound(result.error);
    return ok({
      gym: result.gym,
      current: result.current,
      suggestions: result.suggestions,
    });
  });
}
