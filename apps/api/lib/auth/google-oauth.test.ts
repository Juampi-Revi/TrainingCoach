import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getGoogleLoginConfig, googleLoginAuthorizeUrl } from "./google-oauth";
import { parseGoogleAccessToken, parseGoogleProfile } from "./google-login.service";

describe("google oauth config", () => {
  const originalId = process.env.GOOGLE_CLIENT_ID;
  const originalSecret = process.env.GOOGLE_CLIENT_SECRET;
  const originalApi = process.env.API_BASE_URL;
  const originalNextAuth = process.env.NEXTAUTH_URL;
  const originalRedirect = process.env.GOOGLE_REDIRECT_URI;

  beforeEach(() => {
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;
    delete process.env.API_BASE_URL;
    delete process.env.GOOGLE_REDIRECT_URI;
    process.env.NEXTAUTH_URL = "http://localhost:3003";
  });

  afterEach(() => {
    if (originalId === undefined) delete process.env.GOOGLE_CLIENT_ID;
    else process.env.GOOGLE_CLIENT_ID = originalId;
    if (originalSecret === undefined) delete process.env.GOOGLE_CLIENT_SECRET;
    else process.env.GOOGLE_CLIENT_SECRET = originalSecret;
    if (originalApi === undefined) delete process.env.API_BASE_URL;
    else process.env.API_BASE_URL = originalApi;
    if (originalNextAuth === undefined) delete process.env.NEXTAUTH_URL;
    else process.env.NEXTAUTH_URL = originalNextAuth;
    if (originalRedirect === undefined) delete process.env.GOOGLE_REDIRECT_URI;
    else process.env.GOOGLE_REDIRECT_URI = originalRedirect;
  });

  it("is not configured without both keys", () => {
    process.env.GOOGLE_CLIENT_ID = "id.apps.googleusercontent.com";
    expect(getGoogleLoginConfig().configured).toBe(false);
  });

  it("builds the Google authorize URL with invite state", () => {
    process.env.GOOGLE_CLIENT_ID = "id.apps.googleusercontent.com";
    process.env.GOOGLE_CLIENT_SECRET = "secret";
    const url = new URL(googleLoginAuthorizeUrl("invite-token"));
    expect(url.searchParams.get("client_id")).toBe("id.apps.googleusercontent.com");
    expect(url.searchParams.get("redirect_uri")).toBe("http://localhost:3003/api/v1/auth/google/callback");
    expect(url.searchParams.get("prompt")).toBe("select_account");
    expect(url.searchParams.get("state")).toBe("invite-token");
  });

  it("uses GOOGLE_REDIRECT_URI when set", () => {
    process.env.GOOGLE_CLIENT_ID = "id.apps.googleusercontent.com";
    process.env.GOOGLE_CLIENT_SECRET = "secret";
    process.env.GOOGLE_REDIRECT_URI = "https://api.yourcoachfit.com/api/v1/auth/google/callback";
    expect(getGoogleLoginConfig().redirectUri).toBe(
      "https://api.yourcoachfit.com/api/v1/auth/google/callback",
    );
    delete process.env.GOOGLE_REDIRECT_URI;
  });
});

describe("google profile parse", () => {
  it("reads a Google userinfo payload", () => {
    expect(
      parseGoogleProfile({
        id: "gid-1",
        email: "Juampi@Gmail.com",
        name: "Juampi",
        picture: "https://lh3.googleusercontent.com/a/photo",
        verified_email: true,
      }),
    ).toEqual({
      googleId: "gid-1",
      email: "juampi@gmail.com",
      name: "Juampi",
      picture: "https://lh3.googleusercontent.com/a/photo",
      emailVerified: true,
    });
  });

  it("rejects a payload without email", () => {
    expect(parseGoogleProfile({ id: "gid-1" })).toBeNull();
  });

  it("reads an access token payload", () => {
    expect(parseGoogleAccessToken({ access_token: "ya29.abc" })).toBe("ya29.abc");
    expect(parseGoogleAccessToken({ error: "invalid_grant" })).toBeNull();
  });
});
