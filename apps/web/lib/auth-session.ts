import type { AuthUser, RefreshTokenResponse } from "@regen/types";
import { ApiError } from "./api";

export const TOKEN_KEY = "regen_token";
export const REFRESH_TOKEN_KEY = "regen_refresh_token";
export const USER_KEY = "regen_user";

export function readStoredToken(): string | null {
  try { return window.localStorage.getItem(TOKEN_KEY); } catch { return null; }
}

export function readStoredRefreshToken(): string | null {
  try { return window.localStorage.getItem(REFRESH_TOKEN_KEY); } catch { return null; }
}

export function readCachedUser(): AuthUser | null {
  try {
    const raw = window.localStorage.getItem(USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    return parsed && typeof parsed.id === "string" ? parsed : null;
  } catch {
    return null;
  }
}

export function persistSession(
  token: string,
  refreshToken?: string | null,
  user?: AuthUser | null,
): void {
  try {
    window.localStorage.setItem(TOKEN_KEY, token);
    if (refreshToken) window.localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    if (user) window.localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    /* ignore quota / private mode */
  }
}

export function clearSession(): void {
  try {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(REFRESH_TOKEN_KEY);
    window.localStorage.removeItem(USER_KEY);
  } catch {
    /* ignore */
  }
}

/** Network / gateway failures must never look like “sesión inválida”. */
export function isTransientAuthError(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;
  return error.status === 0 || error.status === 408 || error.status === 502
    || error.status === 503 || error.status === 504;
}

export function isInvalidRefreshError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401 && !isTransientAuthError(error);
}

export function createRefreshSingleFlight(
  refresh: (refreshToken: string) => Promise<RefreshTokenResponse>,
): () => Promise<RefreshTokenResponse> {
  let inFlight: Promise<RefreshTokenResponse> | null = null;
  return function refreshOnce(): Promise<RefreshTokenResponse> {
    if (inFlight) return inFlight;
    inFlight = (async () => {
      const refreshToken = readStoredRefreshToken();
      if (!refreshToken) throw new ApiError("Refresh token inválido", 401);
      const res = await refresh(refreshToken);
      persistSession(res.token, res.refreshToken, res.user);
      return res;
    })().finally(() => {
      inFlight = null;
    });
    return inFlight;
  };
}
