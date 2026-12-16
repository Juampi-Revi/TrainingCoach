import { NextRequest } from "next/server";
import { requireRole } from "@/lib/api-auth";
import { err, ok, unauthorized, withHandler } from "@/lib/api-response";
import { readStravaAppSettings, setStravaSetting } from "@/lib/health/strava-settings.service";

export async function GET(req: NextRequest) {
  return withHandler(async () => {
    const auth = requireRole(req, "coach");
    if (!auth.ok) return unauthorized(auth.message);
    return ok(await readStravaAppSettings());
  });
}

export async function PUT(req: NextRequest) {
  return withHandler(async () => {
    const auth = requireRole(req, "coach");
    if (!auth.ok) return unauthorized(auth.message);

    const body = await req.json().catch(() => ({}));
    const clientId = readString(body.clientId);
    const clientSecret = readString(body.clientSecret);

    if (clientId) {
      if (!/^\d{3,20}$/.test(clientId)) {
        return err("El Client ID de Strava tiene que ser el número de strava.com/settings/api", 400);
      }
      await setStravaSetting("STRAVA_CLIENT_ID", clientId);
    }

    if (clientSecret) {
      if (clientSecret.length < 8 || clientSecret.length > 200) {
        return err("El Client Secret de Strava no parece válido", 400);
      }
      await setStravaSetting("STRAVA_CLIENT_SECRET", clientSecret);
    }

    if (!clientId && !clientSecret) {
      return err("Pegá el Client ID o el Secret", 400);
    }

    return ok(await readStravaAppSettings());
  });
}

function readString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}
