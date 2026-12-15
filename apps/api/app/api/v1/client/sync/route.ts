import { NextRequest } from "next/server";
import { requireWearableUser } from "@/lib/api-auth";
import { ok, unauthorized, err, withHandler } from "@/lib/api-response";
import { listProviderStatus, startProviderConnect, disconnectProvider } from "@/lib/health/connect.service";

function readProvider(body: unknown): string {
  if (typeof body === "object" && body && "provider" in body && typeof body.provider === "string") {
    return body.provider;
  }
  return "";
}

export async function GET(req: NextRequest) {
  return withHandler(async () => {
    const auth = requireWearableUser(req);
    if (!auth.ok) return unauthorized(auth.message);
    const providers = await listProviderStatus(auth.user.sub);
    return ok({ providers });
  });
}

export async function POST(req: NextRequest) {
  return withHandler(async () => {
    const auth = requireWearableUser(req);
    if (!auth.ok) return unauthorized(auth.message);

    const body: unknown = await req.json().catch(() => ({}));
    const provider = readProvider(body);
    const result = await startProviderConnect(auth.user.sub, provider, req);
    if (!result.ok) return err(result.error, result.status);
    return ok({ authUrl: result.authUrl, state: result.state, provider: result.provider });
  });
}

export async function DELETE(req: NextRequest) {
  return withHandler(async () => {
    const auth = requireWearableUser(req);
    if (!auth.ok) return unauthorized(auth.message);

    const body: unknown = await req.json().catch(() => ({}));
    const provider = readProvider(body) || req.nextUrl.searchParams.get("provider") || "";
    const result = await disconnectProvider(auth.user.sub, provider);
    if (!result.ok) return err(result.error, result.status);
    return ok({ success: result.success, message: result.message });
  });
}
