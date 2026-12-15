import { describe, expect, it } from "vitest";
import { accessTokenNeedsRefresh } from "./auth-token";

function fakeToken(expSecondsFromNow: number): string {
  const payload = btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + expSecondsFromNow }));
  return `eyJhbGciOiJub25lIn0.${payload}.sig`;
}

describe("accessTokenNeedsRefresh", () => {
  it("refreshes missing or malformed tokens", () => {
    expect(accessTokenNeedsRefresh(null)).toBe(true);
    expect(accessTokenNeedsRefresh("not-a-jwt")).toBe(true);
  });

  it("refreshes when expiry is within two minutes", () => {
    expect(accessTokenNeedsRefresh(fakeToken(30))).toBe(true);
  });

  it("keeps a token with time left", () => {
    expect(accessTokenNeedsRefresh(fakeToken(60 * 30))).toBe(false);
  });
});
