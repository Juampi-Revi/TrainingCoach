import { prisma } from "@/lib/prisma";
import { ok, err, withHandler } from "@/lib/api-response";

export async function GET() {
  return withHandler(async () => {
    await prisma.user.findFirst({ select: { id: true } });
    return ok({ db: true });
  });
}
