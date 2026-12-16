import type { HealthProviderId } from "@regen/types";
import { prisma } from "@/lib/prisma";
import { getApiBaseUrl } from "@/lib/public-urls";
import { getProvider, getProviderIds } from "./registry";
import { createHealthOauthState } from "./oauth-state";
import { generatePkceVerifier } from "./pkce";

const PROVIDER_PATH: Record<HealthProviderId, string> = {
  garmin: "garmin",
  google_health: "google-health",
  strava: "strava",
};

const PROVIDER_CARDS: Array<{
  id: HealthProviderId;
  name: string;
  description: string;
  icon: string;
  dataTypes: string[];
}> = [
  {
    id: "google_health",
    name: "Google Health",
    description: "Fitbit, Pixel Watch, Health Connect. Amazfit/Zepp en Android si comparte con Health Connect",
    icon: "activity",
    dataTypes: ["steps", "sleep", "heart_rate", "calories", "distance"],
  },
  {
    id: "garmin",
    name: "Garmin",
    description: "Pasos, sueño y actividad cuando el reloj sincroniza",
    icon: "watch",
    dataTypes: ["steps", "sleep", "heart_rate", "stress"],
  },
  {
    id: "strava",
    name: "Strava",
    description: "Entrenamientos (corridas, bici). Amazfit puede exportar corridas a Strava",
    icon: "activity",
    dataTypes: ["activities", "calories", "distance"],
  },
];

const MISSING_CONFIG: Record<HealthProviderId, string> = {
  google_health: "Falta configurar Google Health (GOOGLE_CLIENT_ID)",
  garmin: "Falta GARMIN_CLIENT_ID. Pedí Starter en Garmin Connect Developer Program",
  strava: "Falta el Client ID de Strava. El coach lo pega en Ajustes, no en el env de Docker",
};

type ConnectError = { ok: false; error: string; status: 400 };
type ConnectOk = { ok: true; authUrl: string; state: string; provider: HealthProviderId };
type DisconnectError = { ok: false; error: string; status: 400 };
type DisconnectOk = { ok: true; success: true; message: string };

function asProviderId(value: string): HealthProviderId | null {
  return getProviderIds().includes(value) ? (value as HealthProviderId) : null;
}

function connectError(message: string): ConnectError {
  return { ok: false, error: message, status: 400 };
}

export async function listProviderStatus(userId: string) {
  const connections = await prisma.healthProviderConnection.findMany({
    where: { userId },
    select: {
      provider: true,
      isActive: true,
      lastSyncAt: true,
      lastSyncStatus: true,
      lastError: true,
      providerUserId: true,
      scope: true,
      createdAt: true,
    },
  });
  const statusMap = new Map(connections.map((row) => [row.provider, row]));

  return Promise.all(PROVIDER_CARDS.map(async (card) => {
    const instance = getProvider(card.id);
    return {
      ...card,
      configured: instance ? await instance.configured() : false,
      connection: statusMap.get(card.id) || null,
    };
  }));
}

export async function startProviderConnect(
  userId: string,
  providerRaw: string,
  req?: Request,
): Promise<ConnectError | ConnectOk> {
  const providerId = asProviderId(providerRaw);
  if (!providerId) return connectError("Proveedor no soportado");

  const instance = getProvider(providerId);
  if (!instance) return connectError("Proveedor no disponible");
  if (!(await instance.configured())) {
    return connectError(MISSING_CONFIG[providerId] ?? "Falta configurar el proveedor");
  }

  const codeVerifier = providerId === "garmin" ? generatePkceVerifier() : undefined;
  const redirectUri = `${getApiBaseUrl(req)}/api/v1/client/sync/${PROVIDER_PATH[providerId]}/callback`;
  const state = createHealthOauthState(userId, providerId, { codeVerifier, redirectUri });

  await prisma.healthProviderConnection.upsert({
    where: { userId_provider: { userId, provider: providerId } },
    update: {},
    create: { userId, provider: providerId, isActive: false },
  });

  const authUrl = instance.getAuthUrl(state, redirectUri, { codeVerifier });
  return { ok: true, authUrl, state, provider: providerId };
}

export async function disconnectProvider(userId: string, providerRaw: string): Promise<DisconnectError | DisconnectOk> {
  const providerId = asProviderId(providerRaw);
  if (!providerId) return { ok: false, error: "Provider required", status: 400 };

  await prisma.healthProviderConnection.updateMany({
    where: { userId, provider: providerId },
    data: {
      isActive: false,
      accessToken: null,
      refreshToken: null,
      tokenExpiresAt: null,
      lastSyncStatus: null,
      lastError: null,
    },
  });

  return { ok: true, success: true, message: `${providerId} desconectado` };
}
