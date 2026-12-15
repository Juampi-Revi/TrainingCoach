import { MUSCLE_LABEL } from "@/lib/constants";
import type { IntervalType } from "@regen/types";

export const DEFAULT_SETS = 3;
export const DEFAULT_REPS = "10";
export const DEFAULT_REST_SECONDS = 90;
export const DEFAULT_EXTRA_SECONDS = 30;
export const DEFAULT_INTERVAL_ROUNDS = 8;
export const MAX_INTERVAL_EXERCISES = 2;

export type WizardKind = "strength" | "intervals";

export const STRENGTH_STEPS = ["type", "muscles", "exercises", "sets", "extras", "place"] as const;
export const INTERVAL_STEPS = ["type", "clock", "exercises", "place"] as const;
export const WIZARD_STEPS = STRENGTH_STEPS;

export type WizardStep = (typeof STRENGTH_STEPS)[number] | "clock";

export const STEP_LABEL: Record<WizardStep, string> = {
  type: "Tipo",
  clock: "Reloj",
  muscles: "Músculos",
  exercises: "Ejercicios",
  sets: "Series",
  extras: "Bloques",
  place: "Plan",
};

export const INTERVAL_PRESETS = [
  { id: "20-10" as const, label: "20 / 10", work: 20, rest: 10, intervalType: "tabata" as IntervalType, hint: "Corto y picante." },
  { id: "30-30" as const, label: "30 / 30", work: 30, rest: 30, intervalType: "hiit" as IntervalType, hint: "Más aire entre tandas." },
];

export type IntervalPresetId = (typeof INTERVAL_PRESETS)[number]["id"];

export function stepsFor(kind: WizardKind | null): readonly WizardStep[] {
  return kind === "intervals" ? INTERVAL_STEPS : STRENGTH_STEPS;
}

export function suggestedWorkoutTitle(muscles: string[]): string {
  const labels = muscles.map((key) => MUSCLE_LABEL[key] ?? key).filter(Boolean);
  if (labels.length === 0) return "Entrenamiento de fuerza";
  if (labels.length <= 3) return labels.join(" · ");
  return `${labels.slice(0, 2).join(" · ")} +${labels.length - 2}`;
}

export function suggestedIntervalTitle(work: number, rest: number, rounds: number): string {
  return `${work}/${rest} × ${rounds}`;
}

export function nextStep(step: WizardStep, kind: WizardKind | null = "strength"): WizardStep | null {
  const steps = stepsFor(kind);
  const i = steps.indexOf(step);
  return i >= 0 && i < steps.length - 1 ? steps[i + 1] : null;
}

export function prevStep(step: WizardStep, kind: WizardKind | null = "strength"): WizardStep | null {
  const steps = stepsFor(kind);
  const i = steps.indexOf(step);
  return i > 0 ? steps[i - 1] : null;
}

export function intervalMinutes(work: number, rest: number, rounds: number): number {
  return Math.round(((work + rest) * rounds) / 60);
}
