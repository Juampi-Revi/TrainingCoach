import { prisma } from "@/lib/prisma";
import { isGarminPushKind, parseGarminPush } from "./garmin-push";
import { upsertProviderDayMetrics } from "./sync-engine";

export async function ingestGarminPush(kind: string, body: unknown): Promise<{ ok: true }> {
  if (!isGarminPushKind(kind)) return { ok: true };

  const parsed = parseGarminPush(kind, body);

  if (parsed.deregisterIds.length > 0) {
    await prisma.healthProviderConnection.updateMany({
      where: { provider: "garmin", providerUserId: { in: parsed.deregisterIds } },
      data: {
        isActive: false,
        accessToken: null,
        refreshToken: null,
        tokenExpiresAt: null,
        lastSyncStatus: "success",
        lastError: "Desconectado desde Garmin",
      },
    });
  }

  const byUser = new Map<string, typeof parsed.days>();
  for (const day of parsed.days) {
    const list = byUser.get(day.garminUserId) ?? [];
    list.push(day);
    byUser.set(day.garminUserId, list);
  }

  for (const [garminUserId, days] of byUser) {
    const connection = await prisma.healthProviderConnection.findFirst({
      where: { provider: "garmin", providerUserId: garminUserId, isActive: true },
    });
    if (!connection) continue;

    await upsertProviderDayMetrics(
      connection.userId,
      "garmin",
      connection.id,
      days.map((day) => ({ ...day.metric, rawData: { providerRef: day.providerRef } })),
      days.map((day) => day.providerRef),
    );
  }

  return { ok: true };
}
