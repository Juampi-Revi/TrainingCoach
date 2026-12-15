import { afterEach, describe, expect, it } from "vitest";
import { getApiBaseUrl, isLocalHostUrl, originFromRequest } from "./public-urls";

describe("public urls", () => {
  const originalApi = process.env.API_BASE_URL;
  const originalNextAuth = process.env.NEXTAUTH_URL;

  afterEach(() => {
    if (originalApi === undefined) delete process.env.API_BASE_URL;
    else process.env.API_BASE_URL = originalApi;
    if (originalNextAuth === undefined) delete process.env.NEXTAUTH_URL;
    else process.env.NEXTAUTH_URL = originalNextAuth;
  });

  it("detects local hosts", () => {
    expect(isLocalHostUrl("http://localhost:3003")).toBe(true);
    expect(isLocalHostUrl("https://api.yourcoachfit.com")).toBe(false);
  });

  it("uses the request host when env points to localhost", () => {
    process.env.API_BASE_URL = "http://localhost:3003";
    const req = new Request("https://api.yourcoachfit.com/api/v1/auth/google", {
      headers: {
        host: "api.yourcoachfit.com",
        "x-forwarded-proto": "https",
      },
    });
    expect(getApiBaseUrl(req)).toBe("https://api.yourcoachfit.com");
  });

  it("keeps a public API_BASE_URL", () => {
    process.env.API_BASE_URL = "https://api.yourcoachfit.com/";
    const req = new Request("https://other.example/x", {
      headers: { host: "other.example" },
    });
    expect(getApiBaseUrl(req)).toBe("https://api.yourcoachfit.com");
  });

  it("reads forwarded host", () => {
    const req = new Request("http://127.0.0.1/x", {
      headers: {
        host: "127.0.0.1",
        "x-forwarded-host": "api.yourcoachfit.com",
        "x-forwarded-proto": "https",
      },
    });
    expect(originFromRequest(req)).toBe("https://api.yourcoachfit.com");
  });
});
