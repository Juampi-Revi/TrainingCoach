import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { createHealthOauthState, verifyHealthOauthState } from "./oauth-state";

describe("health oauth state", () => {
  const originalJwtSecret = process.env.JWT_SECRET;

  beforeEach(() => {
    process.env.JWT_SECRET = "test-health-oauth-secret";
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-07-12T12:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
    if (originalJwtSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalJwtSecret;
    }
  });

  it("creates and validates a state for the expected provider", () => {
    const state = createHealthOauthState("user-123", "strava");

    expect(verifyHealthOauthState(state, "strava")).toEqual({
      userId: "user-123",
      provider: "strava",
    });
  });

  it("round-trips a Garmin PKCE verifier inside the signed state", () => {
    const state = createHealthOauthState("user-123", "garmin", { codeVerifier: "verifier-from-pkce" });

    expect(verifyHealthOauthState(state, "garmin")).toEqual({
      userId: "user-123",
      provider: "garmin",
      codeVerifier: "verifier-from-pkce",
    });
  });

  it("round-trips the OAuth redirect URI", () => {
    const state = createHealthOauthState("user-123", "google_health", {
      redirectUri: "https://api.yourcoachfit.com/api/v1/client/sync/google-health/callback",
    });
    expect(verifyHealthOauthState(state, "google_health")).toEqual({
      userId: "user-123",
      provider: "google_health",
      redirectUri: "https://api.yourcoachfit.com/api/v1/client/sync/google-health/callback",
    });
  });

  it("rejects a state for a different provider", () => {
    const state = createHealthOauthState("user-123", "google_health");

    expect(verifyHealthOauthState(state, "strava")).toBeNull();
  });

  it("rejects an expired state", () => {
    const state = createHealthOauthState("user-123", "strava");

    vi.advanceTimersByTime(10 * 60 * 1000 + 1);

    expect(verifyHealthOauthState(state, "strava")).toBeNull();
  });

  it("rejects a missing or tampered state", () => {
    expect(verifyHealthOauthState(null, "strava")).toBeNull();
    expect(verifyHealthOauthState("not-a-state", "strava")).toBeNull();

    const state = createHealthOauthState("user-123", "strava");
    const [payload] = state.split(".");
    expect(verifyHealthOauthState(`${payload}.tampered-signature`, "strava")).toBeNull();
  });
});
