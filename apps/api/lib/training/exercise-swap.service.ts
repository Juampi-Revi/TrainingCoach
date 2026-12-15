import { prisma } from "@/lib/prisma";
import { getAssistantSetting } from "@/lib/assistant/settings.service";

export type GymEquipmentProfile = "free_weights" | "machines" | "bodyweight" | "cable" | "bands";

export type ExerciseSwapSuggestion = {
  exerciseId: string;
  name: string;
  primaryMuscle: string | null;
  equipment: string | null;
  reason: string;
};

export const GYM_PROFILES: GymEquipmentProfile[] = [
  "free_weights",
  "machines",
  "bodyweight",
  "cable",
  "bands",
];

const GYM_LABEL: Record<GymEquipmentProfile, string> = {
  free_weights: "peso libre",
  machines: "máquinas",
  bodyweight: "peso corporal",
  cable: "polea",
  bands: "bandas",
};

const MUSCLE_LABEL: Record<string, string> = {
  chest: "pecho",
  back: "espalda",
  shoulders: "hombros",
  biceps: "bíceps",
  triceps: "tríceps",
  legs: "piernas",
  glutes: "glúteos",
  core: "core",
  calves: "pantorrillas",
  forearms: "antebrazos",
  full_body: "cuerpo completo",
};

type CatalogRow = {
  id: string;
  name: string;
  primaryMuscle: string | null;
  equipment: string | null;
};

export function isGymProfile(value: string): value is GymEquipmentProfile {
  return GYM_PROFILES.includes(value as GymEquipmentProfile);
}

export function classifyEquipment(raw: string | null | undefined, name = ""): GymEquipmentProfile | null {
  const text = `${raw ?? ""} ${name}`.toLowerCase();
  if (!text.trim()) return null;
  if (/banda|band|el[aá]stic/.test(text)) return "bands";
  if (/polea|cable|pulley|cruz/.test(text)) return "cable";
  if (/m[aá]quina|machine|prensa|smith|hack|pec.?deck|extensi[oó]n de|curl femoral/.test(text)) return "machines";
  if (/corporal|bodyweight|sin equipo|suelo|dominada|fondo|plancha/.test(text)) return "bodyweight";
  if (/barra|mancuerna|dumbbell|barbell|kettle|disco|peso libre|landmine/.test(text)) return "free_weights";
  return null;
}

export function defaultGymFor(equipment: string | null | undefined, name = ""): GymEquipmentProfile {
  const current = classifyEquipment(equipment, name);
  if (current === "machines" || current === "cable") return "free_weights";
  if (current) return current;
  return "free_weights";
}

export function movementHints(name: string): string[] {
  const n = name.toLowerCase();
  const hints: string[] = [];
  if (/prensa|sentadilla|squat|hack/.test(n)) hints.push("squat");
  if (/peso muerto|deadlift|rumano|hip thrust|puente/.test(n)) hints.push("hinge");
  if (/zancada|lunge|split|b[úu]lgaro/.test(n)) hints.push("lunge");
  if (/press|banca|militar|hombro/.test(n)) hints.push("press");
  if (/apertura|fly|crucero|pec/.test(n)) hints.push("fly");
  if (/remo|row|jal[oó]n|dominada|pull/.test(n)) hints.push("pull");
  if (/curl/.test(n)) hints.push("curl");
  if (/extensi[oó]n|fondo|triceps|tríceps/.test(n)) hints.push("push_iso");
  if (/elevaci[oó]n|lateral|face pull/.test(n)) hints.push("raise");
  if (/plancha|crunch|abdominal/.test(n)) hints.push("core");
  return hints;
}

export function scoreCandidate(
  gym: GymEquipmentProfile,
  current: CatalogRow,
  candidate: CatalogRow,
): number {
  if (candidate.id === current.id) return -Infinity;
  let score = 0;
  const candidateGym = classifyEquipment(candidate.equipment, candidate.name);
  if (current.primaryMuscle && candidate.primaryMuscle === current.primaryMuscle) score += 50;
  else if (current.primaryMuscle && candidate.primaryMuscle) score -= 20;
  if (candidateGym === gym) score += 35;
  else if (candidateGym) score -= 15;
  const currentHints = movementHints(current.name);
  const candHints = movementHints(candidate.name);
  if (currentHints.some((hint) => candHints.includes(hint))) score += 20;
  if (candidate.name.toLowerCase() === current.name.toLowerCase()) score -= 40;
  return score;
}

export function reasonFor(gym: GymEquipmentProfile, current: CatalogRow, candidate: CatalogRow): string {
  const muscle = MUSCLE_LABEL[candidate.primaryMuscle ?? ""] ?? candidate.primaryMuscle;
  const gymLabel = GYM_LABEL[gym];
  if (muscle) return `Mismo foco (${muscle}) con ${gymLabel}`;
  return `Reemplazo con ${gymLabel} para ${current.name}`;
}

export function selectSwapSuggestions(
  gym: GymEquipmentProfile,
  current: CatalogRow,
  catalog: CatalogRow[],
  limit = 6,
): ExerciseSwapSuggestion[] {
  return catalog
    .map((row) => ({ row, score: scoreCandidate(gym, current, row) }))
    .filter((entry) => entry.score >= 30)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ row }) => ({
      exerciseId: row.id,
      name: row.name,
      primaryMuscle: row.primaryMuscle,
      equipment: row.equipment,
      reason: reasonFor(gym, current, row),
    }));
}

async function rankWithAssistant(
  gym: GymEquipmentProfile,
  current: CatalogRow,
  suggestions: ExerciseSwapSuggestion[],
): Promise<ExerciseSwapSuggestion[] | null> {
  if (suggestions.length === 0) return null;
  const apiKey = await getAssistantSetting("OPENAI_API_KEY");
  if (!apiKey) return null;
  const model = (await getAssistantSetting("OPENAI_MODEL")) || "gpt-6-luna";
  try {
    const res = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model,
        store: false,
        reasoning: { effort: "low" },
        instructions:
          "Elegí hasta 4 reemplazos del listado. Respondé solo JSON: [{id, reason}]. reason en español, máx 90 caracteres. Solo ids del listado.",
        input: `Ejercicio: ${current.name} (${current.equipment ?? "sin equipo"}). Gym: ${GYM_LABEL[gym]}. Candidatos: ${JSON.stringify(
          suggestions.map((row) => ({ id: row.exerciseId, name: row.name, equipment: row.equipment })),
        )}`,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const body = (await res.json()) as {
      output?: Array<{ content?: Array<{ type?: string; text?: string }> }>;
    };
    const text = (body.output ?? [])
      .flatMap((item) => item.content ?? [])
      .filter((part) => part.type === "output_text" && part.text)
      .map((part) => part.text)
      .join("\n");
    const match = text.match(/\[[\s\S]*\]/);
    if (!match) return null;
    const parsed: unknown = JSON.parse(match[0]);
    if (!Array.isArray(parsed)) return null;
    const byId = new Map(suggestions.map((row) => [row.exerciseId, row]));
    const ranked: ExerciseSwapSuggestion[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== "object") continue;
      const rec = item as { id?: unknown; reason?: unknown };
      if (typeof rec.id !== "string") continue;
      const found = byId.get(rec.id);
      if (!found) continue;
      ranked.push({
        ...found,
        reason: typeof rec.reason === "string" && rec.reason.trim() ? rec.reason.trim() : found.reason,
      });
    }
    return ranked.length > 0 ? ranked.slice(0, 4) : null;
  } catch {
    return null;
  }
}

export async function suggestExerciseSwaps(args: {
  clientUserId: string;
  sessionId: string;
  wseId: string;
  gym: GymEquipmentProfile;
}) {
  const session = await prisma.workoutSession.findFirst({
    where: { id: args.sessionId, clientUserId: args.clientUserId },
    select: {
      workoutTemplate: { select: { coachUserId: true } },
    },
  });
  if (!session) return { ok: false as const, error: "Sesión no encontrada", status: 404 as const };

  const wse = await prisma.workoutSessionExercise.findFirst({
    where: { id: args.wseId, workoutSessionId: args.sessionId },
    select: {
      performedExercise: { select: { id: true, name: true, primaryMuscle: true, equipment: true } },
    },
  });
  if (!wse?.performedExercise) return { ok: false as const, error: "Ejercicio de sesión no encontrado", status: 404 as const };

  const current = wse.performedExercise;
  let coachUserId = session.workoutTemplate?.coachUserId ?? null;
  if (!coachUserId) {
    const link = await prisma.coachClient.findFirst({
      where: { clientUserId: args.clientUserId, status: "active" },
      select: { coachUserId: true },
    });
    coachUserId = link?.coachUserId ?? null;
  }

  const catalog = await prisma.exercise.findMany({
    where: {
      id: { not: current.id },
      OR: coachUserId
        ? [{ isSystem: true }, { coachUserId }]
        : [{ isSystem: true }],
      ...(current.primaryMuscle ? { primaryMuscle: current.primaryMuscle } : {}),
    },
    select: { id: true, name: true, primaryMuscle: true, equipment: true },
    take: 80,
  });

  let pool = catalog;
  if (pool.length < 8) {
    pool = await prisma.exercise.findMany({
      where: {
        id: { not: current.id },
        OR: coachUserId
          ? [{ isSystem: true }, { coachUserId }]
          : [{ isSystem: true }],
      },
      select: { id: true, name: true, primaryMuscle: true, equipment: true },
      take: 80,
    });
  }

  const selected = selectSwapSuggestions(args.gym, current, pool);
  const ranked = await rankWithAssistant(args.gym, current, selected);
  return {
    ok: true as const,
    gym: args.gym,
    current: {
      id: current.id,
      name: current.name,
      equipment: current.equipment,
      primaryMuscle: current.primaryMuscle,
    },
    suggestions: ranked ?? selected.slice(0, 4),
  };
}
