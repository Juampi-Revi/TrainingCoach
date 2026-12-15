import { prisma } from "@/lib/prisma";
import { ok, withHandler } from "@/lib/api-response";

export async function GET() {
  return withHandler(async () => {
    await prisma.user.findFirst({ select: { id: true } });
    return ok({ status: "ok" });
  });
}

export async function HEAD() {
  return GET();
}
