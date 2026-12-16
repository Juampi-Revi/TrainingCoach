import { prisma } from "@/lib/prisma";
import { previewSecret } from "@/lib/assistant/settings.service";

export const STRAVA_SETTING_KEYS = ["STRAVA_CLIENT_ID", "STRAVA_CLIENT_SECRET"] as const;
export type StravaSettingKey = (typeof STRAVA_SETTING_KEYS)[number];

export async function getStravaCredentials(): Promise<{ clientId: string; clientSecret: string }> {
  const [idRow, secretRow] = await Promise.all([
    prisma.appSetting.findUnique({ where: { key: "STRAVA_CLIENT_ID" } }),
    prisma.appSetting.findUnique({ where: { key: "STRAVA_CLIENT_SECRET" } }),
  ]);
  return {
    clientId: idRow?.value.trim() || "",
    clientSecret: secretRow?.value.trim() || "",
  };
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
