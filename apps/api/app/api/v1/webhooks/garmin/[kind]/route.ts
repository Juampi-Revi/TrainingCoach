import { NextRequest } from "next/server";
import { ok, err, withHandler } from "@/lib/api-response";
import { ingestGarminPush } from "@/lib/health/garmin-push.service";
import { isGarminPushKind } from "@/lib/health/garmin-push";

type Ctx = { params: Promise<{ kind: string }> };

export async function GET() {
  return new Response("ok", { status: 200 });
}

export async function POST(req: NextRequest, { params }: Ctx) {
  return withHandler(async () => {
    const { kind } = await params;
    if (!isGarminPushKind(kind)) return err("Tipo Garmin no soportado", 404);

    const body: unknown = await req.json().catch(() => null);
    await ingestGarminPush(kind, body);
    return ok({ received: true });
  });
}
