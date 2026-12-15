import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/api-auth";
import { err, forbidden, notFound, ok, unauthorized, withHandler } from "@/lib/api-response";

type Ctx = { params: Promise<{ clientUserId: string }> };

export async function PATCH(req: NextRequest, { params }: Ctx) {
  return withHandler(async () => {
    const auth = requireRole(req, "coach");
    if (!auth.ok) return unauthorized(auth.message);

    const { clientUserId } = await params;
    const rel = await prisma.coachClient.findFirst({
      where: { coachUserId: auth.user.sub, clientUserId, status: "active" },
      select: { id: true },
    });
    if (!rel) return forbidden();

    const body = await req.json().catch(() => ({}));
    if (typeof body.enabled !== "boolean") return err("enabled debe ser boolean", 400);

    const client = await prisma.user.findFirst({
      where: { id: clientUserId, role: "client" },
      select: { id: true },
    });
    if (!client) return notFound("Alumno no encontrado");

    const updated = await prisma.user.update({
      where: { id: clientUserId },
      data: { assistantBeta: body.enabled },
      select: { assistantBeta: true },
    });
    return ok({ assistantBeta: updated.assistantBeta });
  });
}
