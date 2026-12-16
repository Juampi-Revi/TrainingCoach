import {
  HealthProvider,
  NormalizedDailyMetrics,
  OauthExchangeOptions,
  ProviderTokens,
  UserProfile,
} from "../types";
import { pkceChallenge } from "../pkce";
import { runtimeEnv } from "@/lib/assistant/runtime-env";

const AUTH_URL = "https://connect.garmin.com/oauth2Confirm";
const TOKEN_URL = "https://connectapi.garmin.com/di-oauth2-service/oauth/token";
const USER_ID_URLS = [
  "https://apis.garmin.com/wellness-api/rest/user/id",
  "https://connectapi.garmin.com/user/id",
];

export class GarminProvider implements HealthProvider {
  readonly name = "Garmin Connect";

  private get clientId(): string {
    return runtimeEnv("GARMIN_CLIENT_ID").trim();
  }

  private get clientSecret(): string {
    return runtimeEnv("GARMIN_CLIENT_SECRET").trim();
  }

  async configured(): Promise<boolean> {
    return Boolean(this.clientId && this.clientSecret);
  }

  getAuthUrl(state: string, redirectUri: string, options?: OauthExchangeOptions): string {
    if (!options?.codeVerifier) {
      throw new Error("Garmin PKCE requiere code_verifier");
    }
    const params = new URLSearchParams({
      response_type: "code",
      client_id: this.clientId,
      code_challenge: pkceChallenge(options.codeVerifier),
      code_challenge_method: "S256",
      redirect_uri: redirectUri,
      state,
    });
    return `${AUTH_URL}?${params.toString()}`;
  }

  async exchangeCode(code: string, redirectUri: string, options?: OauthExchangeOptions): Promise<ProviderTokens> {
    if (!options?.codeVerifier) {
      throw new Error("Garmin PKCE requiere code_verifier");
    }
    return this.requestToken({
      grant_type: "authorization_code",
      code,
      code_verifier: options.codeVerifier,
      redirect_uri: redirectUri,
    });
  }

  async refreshToken(tokens: ProviderTokens): Promise<ProviderTokens> {
    if (!tokens.refreshToken) return tokens;
    return this.requestToken({
      grant_type: "refresh_token",
      refresh_token: tokens.refreshToken,
    });
  }

  async fetchDailyMetrics(): Promise<NormalizedDailyMetrics[]> {
    // Garmin Starter is push-only. Data arrives via /api/v1/webhooks/garmin/*.
    return [];
  }

  async getUserProfile(tokens: ProviderTokens): Promise<UserProfile> {
    for (const url of USER_ID_URLS) {
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${tokens.accessToken}` },
      });
      if (!response.ok) continue;
      const data = (await response.json()) as { userId?: string; id?: string };
      const id = data.userId || data.id;
      if (id) return { id: String(id) };
    }
    throw new Error("No se pudo leer el userId de Garmin");
  }

  private async requestToken(body: Record<string, string>): Promise<ProviderTokens> {
    const response = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: this.clientId,
        client_secret: this.clientSecret,
        ...body,
      }),
    });

    if (!response.ok) {
      throw new Error(`Garmin token failed: ${response.status} ${response.statusText}`);
    }

    const data = (await response.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
    };
    if (!data.access_token) {
      throw new Error("Garmin no devolvió access_token");
    }

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: new Date(Date.now() + Math.max((data.expires_in ?? 86400) - 600, 60) * 1000),
    };
  }
}
