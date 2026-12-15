import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api";
import { openSessionConflictFromError } from "./open-session";

describe("openSessionConflictFromError", () => {
  it("reads the open session from a 409 conflict", () => {
    const error = new ApiError("Ya hay un entrenamiento en curso", 409, {
      id: "s1",
      title: "Día A",
      setsCount: 4,
      targetSetsCount: 12,
    }, "open_session");
    expect(openSessionConflictFromError(error)).toEqual({
      id: "s1",
      title: "Día A",
      setsCount: 4,
      targetSetsCount: 12,
    });
  });

  it("ignores a plan-changed 409", () => {
    expect(openSessionConflictFromError(new ApiError("Tu coach actualizó el plan", 409))).toBeNull();
  });
});
