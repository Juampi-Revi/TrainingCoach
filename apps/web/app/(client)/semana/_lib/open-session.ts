import { ApiError } from "@/lib/api";
import type { OpenSessionConflict } from "@regen/types";

export function openSessionConflictFromError(error: unknown): OpenSessionConflict | null {
  if (!(error instanceof ApiError) || error.code !== "open_session") return null;
  const details = error.details;
  if (!details || typeof details !== "object") return null;
  const row = details as Record<string, unknown>;
  if (typeof row.id !== "string" || typeof row.title !== "string") return null;
  return {
    id: row.id,
    title: row.title,
    setsCount: typeof row.setsCount === "number" ? row.setsCount : 0,
    targetSetsCount: typeof row.targetSetsCount === "number" ? row.targetSetsCount : 0,
  };
}
