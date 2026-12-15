import { describe, expect, it } from "vitest";
import { generatePkceVerifier, pkceChallenge } from "./pkce";

describe("pkce", () => {
  it("generates a verifier long enough for Garmin PKCE", () => {
    const verifier = generatePkceVerifier();
    expect(verifier.length).toBeGreaterThanOrEqual(43);
  });

  it("hashes the verifier to a stable challenge", () => {
    const verifier = "a".repeat(43);
    expect(pkceChallenge(verifier)).toBe(pkceChallenge(verifier));
    expect(pkceChallenge(verifier)).not.toBe(pkceChallenge(`${verifier}x`));
  });
});
