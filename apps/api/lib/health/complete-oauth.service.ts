import { NextRequest, NextResponse } from "next/server";
import type { HealthProviderId } from "@regen/types";
import { prisma } from "@/lib/prisma";
import { getApiBaseUrl, getWebBaseUrl } from "@/lib/public-urls";
import { getProvider } from "./registry";
import { verifyHealthOauthState } from "./oauth-state";
import { syncUserProvider } from "./sync-engine";

const PATH: Record<HealthProviderId, string> = {
  garmin: "garmin",
  google_health: "google-health",
  strava: "strava",
};

const DENIED: Record<HealthProviderId, string> = {
  garmin: "garmin_denied",
  google_health: "google_denied",
  strava: "strava_denied",
};

const FAILED: Record<HealthProviderId, string> = {
  garmin: "garmin_failed",
  google_health: "google_failed",
  strava: "strava_failed",
};

export function oauthFailedQuery(providerId: HealthProviderId): string {
  return `error=${FAILED[providerId]}`;
}

export async function wearableResultUrl(query: string, userId?: string | null) {
  let path = "/cuenta/wearable";
  if (userId) {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
    if (user?.role === "coach" || user?.role === "gym") path = "/coach/settings/wearable";
  }
  return `${getWebBaseUrl()}${path}?${query}`;
}

export async function handleHealthOauthCallback(req: NextRequest, providerId: HealthProviderId) {
  const { searchParams } = new URL(req.url);
  const state = searchParams.get("state");
  const parsed = verifyHealthOauthState(state, providerId);
  try {
    const query = await completeHealthOauth(
      providerId,
      searchParams.get("code"),
      state,
      searchParams.get("error"),
      req,
    );
    return NextResponse.redirect(await wearableResultUrl(query, parsed?.userId));
  } catch (err) {
    console.error(`[${providerId} OAuth Error]`, err);
    return NextResponse.redirect(await wearableResultUrl(oauthFailedQuery(providerId), parsed?.userId));
  }
}

export async function completeHealthOauth(
  providerId: HealthProviderId,
  code: string | null,
  state: string | null,
  error: string | null,
  req?: Request,
): Promise<string> {
  if (error || !code) return `error=${DENIED[providerId]}`;

  const oauthState = verifyHealthOauthState(state, providerId);
  if (!oauthState) return "error=invalid_state";

  const provider = getProvider(providerId);
  if (!provider) return "error=provider_not_found";

  const redirectUri =
    oauthState.redirectUri ||
    `${getApiBaseUrl(req)}/api/v1/client/sync/${PATH[providerId]}/callback`;
  const tokens = await provider.exchangeCode(code, redirectUri, {
    codeVerifier: oauthState.codeVerifier,
  });

  let profileId: string = providerId;
  try {
    const profile = await provider.getUserProfile(tokens);
    profileId = profile.id;
  } catch (profileError) {
    if (providerId === "garmin") throw profileError;
  }

  const existing = await prisma.healthProviderConnection.findFirst({
    where: {
      provider: providerId,
      providerUserId: profileId,
      userId: { not: oauthState.userId },
      isActive: true,
    },
  });
  if (existing) return "error=account_in_use";

  await prisma.healthProviderConnection.upsert({
    where: { userId_provider: { userId: oauthState.userId, provider: providerId } },
    update: {
      isActive: true,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      tokenExpiresAt: tokens.expiresAt,
      providerUserId: profileId,
      lastSyncAt: new Date(),
      lastSyncStatus: "pending",
      lastError: null,
    },
    create: {
      userId: oauthState.userId,
      provider: providerId,
      isActive: true,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      tokenExpiresAt: tokens.expiresAt,
      providerUserId: profileId,
      lastSyncAt: new Date(),
      lastSyncStatus: "pending",
    },
  });

  await syncUserProvider(oauthState.userId, providerId);
  return `connected=${providerId}`;
}
