export interface CatalogExercise {
  id: string;
  name: string;
  primaryMuscle: string | null;
  equipment: string | null;
  thumbnailUrl: string | null;
  source?: string | null;
  sourceId?: string | null;
  isFavorite?: boolean;
}

export interface PickedExercise {
  id: string;
  name: string;
  primaryMuscle: string | null;
  equipment: string | null;
  thumbnailUrl: string | null;
  source?: string | null;
  sourceId?: string | null;
  targetSets: number;
  targetReps: string;
  restSeconds: number;
  durationSeconds?: number;
}

export type ExtraBlockKind = "warmup" | "cooldown";

export interface WizardApi {
  get: <T>(path: string) => Promise<T>;
  post: <T>(path: string, body?: unknown) => Promise<T>;
  put: <T>(path: string, body?: unknown) => Promise<T>;
}

export interface WizardPlanOption {
  id: string;
  title: string;
  weeksCount: number;
  periodDays: number;
}
