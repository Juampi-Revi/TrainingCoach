import { afterEach, describe, expect, it } from "vitest";
import { corsAllowOrigin } from "./cors-origin";

describe("corsAllowOrigin", () => {
  const originalFront = process.env.FRONTEND_URL;
  const originalWeb = process.env.NEXT_PUBLIC_WEB_URL;

  afterEach(() => {
    if (originalFront === undefined) delete process.env.FRONTEND_URL;
    else process.env.FRONTEND_URL = originalFront;
    if (originalWeb === undefined) delete process.env.NEXT_PUBLIC_WEB_URL;
    else process.env.NEXT_PUBLIC_WEB_URL = originalWeb;
  });

  it("allows localhost", () => {
    expect(corsAllowOrigin("http://localhost:3001")).toBe("http://localhost:3001");
  });

  it("allows the same host with or without www and trailing slash in env", () => {
    process.env.FRONTEND_URL = "https://yourcoachfit.com/";
    expect(corsAllowOrigin("https://yourcoachfit.com")).toBe("https://yourcoachfit.com");
    expect(corsAllowOrigin("https://www.yourcoachfit.com")).toBe("https://www.yourcoachfit.com");
  });

  it("rejects a different host", () => {
    process.env.FRONTEND_URL = "https://yourcoachfit.com";
    expect(corsAllowOrigin("https://evil.example")).toBeNull();
  });
});
