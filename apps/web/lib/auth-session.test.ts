import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "./api";
import {
  USER_KEY,
  clearSession,
  createRefreshSingleFlight,
  isInvalidRefreshError,
  isTransientAuthError,
  persistSession,
  readCachedUser,
  readStoredRefreshToken,
} from "./auth-session";
import type { AuthUser, RefreshTokenResponse } from "@regen/types";

const user: AuthUser = {
  id: "u1",
  email: "a@b.c",
  name: "Ana",
  avatarUrl: null,
  role: "client",
  billingStatus: "good",
};

function refreshRes(token: string, refreshToken: string): RefreshTokenResponse {
  return {
    token,
    refreshToken,
    refreshTokenExpiresAt: new Date().toISOString(),
    user,
  };
}

describe("auth-session", () => {
  afterEach(() => {
    localStorage.clear();
  });

  it("does not treat network errors as an invalid session", () => {
    expect(isTransientAuthError(new ApiError("offline", 0))).toBe(true);
    expect(isTransientAuthError(new ApiError("db", 503))).toBe(true);
    expect(isInvalidRefreshError(new ApiError("offline", 0))).toBe(false);
    expect(isInvalidRefreshError(new ApiError("Refresh token inválido", 401))).toBe(true);
  });

  it("keeps a cached user across persist/clear", () => {
    persistSession("access", "refresh", user);
    expect(readCachedUser()?.id).toBe("u1");
    expect(readStoredRefreshToken()).toBe("refresh");
    clearSession();
    expect(readCachedUser()).toBeNull();
    expect(readStoredRefreshToken()).toBeNull();
  });

  it("ignores a corrupted cached user", () => {
    localStorage.setItem(USER_KEY, "{not-json");
    expect(readCachedUser()).toBeNull();
  });

  it("shares one in-flight refresh across concurrent callers", async () => {
    persistSession("old", "rt-1");
    let calls = 0;
    const refresh = vi.fn(async () => {
      calls += 1;
      await new Promise((r) => setTimeout(r, 20));
      return refreshRes("new-access", "rt-2");
    });
    const refreshOnce = createRefreshSingleFlight(refresh);
    const [a, b] = await Promise.all([refreshOnce(), refreshOnce()]);
    expect(calls).toBe(1);
    expect(a.token).toBe("new-access");
    expect(b.refreshToken).toBe("rt-2");
    expect(readStoredRefreshToken()).toBe("rt-2");
  });

  it("reads the latest stored refresh token, not a stale closure", async () => {
    persistSession("old", "rt-stale");
    const refresh = vi.fn(async (rt: string) => {
      expect(rt).toBe("rt-fresh");
      return refreshRes("access", "rt-next");
    });
    const refreshOnce = createRefreshSingleFlight(refresh);
    persistSession("old", "rt-fresh");
    await refreshOnce();
    expect(refresh).toHaveBeenCalledWith("rt-fresh");
  });
});
