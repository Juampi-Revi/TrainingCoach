import { prisma } from "@/lib/prisma";
import { runtimeEnv } from "@/lib/assistant/runtime-env";
import { previewSecret } from "@/lib/assistant/settings.service";

export const STRAVA_SETTING_KEYS = ["STRAVA_CLIENT_ID", "STRAVA_CLIENT_SECRET"] as const;
export type StravaSettingKey = (typeof STRAVA_SETTING_KEYS)[number];

let hydrated = false;
let hydrateLock: Promise<void> | null = null;

export async function hydrateStravaSettings() {
  if (hydrated) return;
  if (!hydrateLock) {
    hydrateLock = runHydrate()
      .then(() => {
        hydrated = true;
      })
      .finally(() => {
        hydrateLock = null;
      });
  }
  await hydrateLock;
}

export async function getStravaCredentials(): Promise<{ clientId: string; clientSecret: string }> {
  await hydrateStravaSettings();
  const [idRow, secretRow] = await Promise.all([
    prisma.appSetting.findUnique({ where: { key: "STRAVA_CLIENT_ID" } }),
    prisma.appSetting.findUnique({ where: { key: "STRAVA_CLIENT_SECRET" } }),
  ]);
  return {
    clientId: idRow?.value.trim() || envValue("STRAVA_CLIENT_ID"),
    clientSecret: secretRow?.value.trim() || envValue("STRAVA_CLIENT_SECRET"),
  };
}

/** Same pattern as Google Health: static process.env so Dockploy build-args inline. Snapshot covers runtime-only vars. */
function envValue(key: StravaSettingKey): string {
  const fromSnapshot = runtimeEnv(key).trim();
  if (fromSnapshot) return fromSnapshot;
  if (key === "STRAVA_CLIENT_ID") return (process.env.STRAVA_CLIENT_ID ?? "").trim();
  return (process.env.STRAVA_CLIENT_SECRET ?? "").trim();
}

export async function setStravaSetting(key: StravaSettingKey, value: string) {
  const trimmed = value.trim();
  await prisma.appSetting.upsert({
    where: { key },
    update: { value: trimmed },
    create: { key, value: trimmed },
  });
}

export async function readStravaAppSettings() {
  const { clientId, clientSecret } = await getStravaCredentials();
  return {
    hasClientId: clientId.length > 0,
    hasClientSecret: clientSecret.length > 0,
    clientIdPreview: previewSecret(clientId),
    clientSecretPreview: previewSecret(clientSecret),
  };
}

async function runHydrate() {
  for (const key of STRAVA_SETTING_KEYS) {
    const existing = await prisma.appSetting.findUnique({ where: { key } });
    if (existing?.value.trim()) continue;
    const fromEnv = envValue(key);
    if (!fromEnv) continue;
    await prisma.appSetting.upsert({
      where: { key },
      update: { value: fromEnv },
      create: { key, value: fromEnv },
    });
  }
}
