import { describe, expect, it } from "vitest";
import { parseEmails, previewSecret } from "./settings.service";

describe("previewSecret", () => {
  it("hides a key and keeps a short tail", () => {
    expect(previewSecret("")).toBeNull();
    expect(previewSecret("short")).toBe("••••");
    expect(previewSecret("sk-proj-abcdefghijklmnop")).toBe("sk-…mnop");
  });
});

describe("parseEmails", () => {
  it("reads a comma list and ignores junk", () => {
    expect(parseEmails("client@example.com, Alumno2@example.com")).toEqual([
      "client@example.com",
      "alumno2@example.com",
    ]);
    expect(parseEmails("not-an-email, foo@bar.com")).toEqual(["foo@bar.com"]);
  });
});
