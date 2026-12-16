import { prisma } from "@/lib/prisma";
import { getAssistantSetting } from "@/lib/assistant/settings.service";
import {
  gymEquipmentLabel,
  mergeAssistantIdeas,
  mergePlaybookSuggestions,
  parseAssistantSwapJson,
  slugSwapName,
  type AssistantIdea,
} from "./exercise-swap-playbook";

export type GymEquipmentProfile = "free_weights" | "machines" | "bodyweight" | "cable" | "bands";

export type ExerciseSwapSuggestion = {
  exerciseId: string | null;
  name: string;
  primaryMuscle: string | null;
  equipment: string | null;
  reason: string;
  inCatalog: boolean;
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
  if (/barra|mancuerna|dumbbell|barbell|kettle|disco|peso libre|landmine|banco|bench/.test(text)) {
    return "free_weights";
  }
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
  if (/press|banca|bench|militar|hombro|overhead/.test(n)) hints.push("press");
  if (/apertura|fly|crucero|pec/.test(n)) hints.push("fly");
  if (/remo|row|jal[oó]n|dominada|pull/.test(n)) hints.push("pull");
  if (/femoral|isquio|hamstring|leg curl|curl de pierna/.test(n)) hints.push("leg_curl");
  else if (/curl/.test(n)) hints.push("curl");
  if (/extensi[oó]n|fondo|triceps|tríceps/.test(n)) hints.push("push_iso");
  if (/elevaci[oó]n|lateral|face pull/.test(n)) hints.push("raise");
  if (/plancha|crunch|abdominal/.test(n)) hints.push("core");
  return hints;
}

/** Finer family used to avoid 4 clones of the same lift. */
export function movementFamily(name: string): string {
  const n = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (/apertura|fly|pec.?deck/.test(n)) return "fly";
  if (/inclinad/.test(n) && /press|banca|bench/.test(n)) return "incline_press";
  if (/declinad/.test(n) && /press|banca|bench/.test(n)) return "decline_press";
  if (/press.*banca|bench press|press banca/.test(n) || (/banca|bench/.test(n) && /press/.test(n))) {
    return "flat_press";
  }
  if (/militar|overhead|hombro|shoulder press/.test(n)) return "ohp";
  if (/prensa|sentadilla|squat|hack/.test(n)) return "squat";
  if (/peso muerto|deadlift|rumano/.test(n)) return "hinge";
  if (/hip thrust|puente/.test(n)) return "thrust";
  if (/zancada|lunge|split|bulgaro/.test(n)) return "lunge";
  if (/remo|row/.test(n)) return "row";
  if (/jalon|dominada|pull.?up|pulldown/.test(n)) return "vertical_pull";
  if (/femoral|isquio|hamstring|leg curl|curl de pierna/.test(n)) return "leg_curl";
  if (/curl/.test(n)) return "curl";
  if (/extension.*cuadr|leg extension/.test(n)) return "leg_ext";
  if (/fondo|dip|tricep/.test(n)) return "triceps";
  if (/elevacion|lateral raise/.test(n)) return "raise";
  if (/plancha|crunch|abdominal/.test(n)) return "core";
  return n.replace(/\b(barra|barbell|mancuerna[s]?|dumbbells?|maquina|machine|polea|cable|con|de|del|al|la|el)\b/g, " ").replace(/\s+/g, " ").trim();
}

const FAMILY_LABEL: Record<string, string> = {
  squat: "mismo patrón de sentadilla",
  hinge: "misma bisagra de cadera",
  thrust: "mismo empuje de cadera",
  lunge: "mismo patrón de zancada",
  flat_press: "press horizontal",
  incline_press: "press inclinado",
  decline_press: "press declinado",
  ohp: "press vertical",
  fly: "apertura de pecho",
  row: "remo",
  vertical_pull: "jalón / dominada",
  curl: "curl",
  leg_curl: "curl femoral",
  leg_ext: "extensión de cuádriceps",
  triceps: "extensión de tríceps",
  raise: "elevación",
  core: "core",
};

export function relatedMuscles(muscle: string | null): string[] | null {
  if (!muscle) return null;
  if (muscle === "legs") return ["legs", "glutes"];
  if (muscle === "glutes") return ["glutes", "legs"];
  return [muscle];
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
  else if (
    current.primaryMuscle
    && candidate.primaryMuscle
    && relatedMuscles(current.primaryMuscle)?.includes(candidate.primaryMuscle)
  ) score += 22;
  else if (current.primaryMuscle && candidate.primaryMuscle) score -= 25;
  if (candidateGym === gym) score += 40;
  else if (candidateGym) score -= 25;
  else score -= 8;
  const currentHints = movementHints(current.name);
  const candHints = movementHints(candidate.name);
  if (currentHints.some((hint) => candHints.includes(hint))) score += 40;
  else if (currentHints.length > 0) score -= 20;
  if (movementFamily(candidate.name) === movementFamily(current.name)) score -= 18;
  if (candidate.name.toLowerCase() === current.name.toLowerCase()) score -= 50;
  return score;
}

export function reasonFor(gym: GymEquipmentProfile, current: CatalogRow, candidate: CatalogRow): string {
  const muscle = MUSCLE_LABEL[candidate.primaryMuscle ?? ""] ?? candidate.primaryMuscle;
  const gymLabel = GYM_LABEL[gym];
  const family = movementFamily(candidate.name);
  const familyLabel = FAMILY_LABEL[family];
  if (familyLabel && muscle) return `${familyLabel} · ${muscle} · ${gymLabel}`;
  if (familyLabel) return `${familyLabel} con ${gymLabel}`;
  if (muscle) return `Mismo foco (${muscle}) con ${gymLabel}`;
  return `Reemplazo con ${gymLabel} para ${current.name}`;
}

export function selectSwapSuggestions(
  gym: GymEquipmentProfile,
  current: CatalogRow,
  catalog: CatalogRow[],
  limit = 6,
): ExerciseSwapSuggestion[] {
  const ranked = catalog
    .map((row) => ({ row, score: scoreCandidate(gym, current, row) }))
    .filter((entry) => entry.score >= 40)
    .sort((a, b) => b.score - a.score);

  const gymMatched = ranked.filter((entry) => classifyEquipment(entry.row.equipment, entry.row.name) === gym);
  const pool = gymMatched.length >= 3 ? gymMatched : ranked;
  const currentFamily = movementFamily(current.name);
  const picked: CatalogRow[] = [];
  const usedFamilies = new Set<string>();

  const tryPick = (entry: (typeof pool)[number], allowSameFamily: boolean) => {
    if (picked.length >= limit) return;
    if (picked.some((row) => row.id === entry.row.id)) return;
    const family = movementFamily(entry.row.name);
    if (!allowSameFamily && family === currentFamily) return;
    if (usedFamilies.has(family)) return;
    usedFamilies.add(family);
    picked.push(entry.row);
  };

  const best = pool[0];
  if (best) {
    picked.push(best.row);
    usedFamilies.add(movementFamily(best.row.name));
  }
  for (const entry of pool) tryPick(entry, false);
  for (const entry of pool) tryPick(entry, true);

  return picked.map((row) => ({
    exerciseId: row.id,
    name: row.name,
    primaryMuscle: row.primaryMuscle,
    equipment: row.equipment,
    reason: reasonFor(gym, current, row),
    inCatalog: true,
  }));
}

async function rankWithAssistant(
  gym: GymEquipmentProfile,
  current: CatalogRow,
  suggestions: ExerciseSwapSuggestion[],
): Promise<{ ranked: ExerciseSwapSuggestion[] | null; ideas: AssistantIdea[] }> {
  const empty = { ranked: null as ExerciseSwapSuggestion[] | null, ideas: [] as AssistantIdea[] };
  const apiKey = await getAssistantSetting("OPENAI_API_KEY");
  if (!apiKey) return empty;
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
          "Sos un coach. NO busques en internet. Usá conocimiento de entrenamiento. JSON: {catalog:[{id,reason}], ideas:[{name,equipment,reason}]}. catalog: hasta 4 ids del listado, mismo patrón (prensa→sentadilla, no prensa→curl). ideas: 1-2 reemplazos ejecutables HOY con el equipo pedido, aunque no estén en el listado. Incluí hacks de gym (curl femoral boca abajo con mancuerna/disco entre los pies). reason: cómo se hace, español, máx 110 caracteres. Sin URLs, sin máquinas que el alumno no tiene.",
        input: `Ejercicio original: ${current.name} (${current.equipment ?? "sin equipo"}, ${current.primaryMuscle ?? "músculo N/A"}). Equipo disponible: ${GYM_LABEL[gym]}. Candidatos en la app: ${JSON.stringify(
          suggestions.map((row) => ({ id: row.exerciseId, name: row.name, equipment: row.equipment, muscle: row.primaryMuscle })),
        )}`,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return empty;
    const body = (await res.json()) as {
      output?: Array<{ content?: Array<{ type?: string; text?: string }> }>;
    };
    const text = (body.output ?? [])
      .flatMap((item) => item.content ?? [])
      .filter((part) => part.type === "output_text" && part.text)
      .map((part) => part.text)
      .join("\n");
    const parsed = parseAssistantSwapJson(text);
    if (!parsed) return empty;
    const byId = new Map(
      suggestions
        .filter((row) => row.exerciseId)
        .map((row) => [row.exerciseId as string, row]),
    );
    const ranked: ExerciseSwapSuggestion[] = [];
    const seen = new Set<string>();
    for (const item of parsed.catalog) {
      if (seen.has(item.id)) continue;
      const found = byId.get(item.id);
      if (!found) continue;
      seen.add(item.id);
      ranked.push({
        ...found,
        reason: item.reason?.trim() ? item.reason.trim() : found.reason,
      });
    }
    return {
      ranked: ranked.length >= 2 ? ranked.slice(0, 4) : null,
      ideas: parsed.ideas.slice(0, 2),
    };
  } catch {
    return empty;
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

  const muscles = relatedMuscles(current.primaryMuscle);
  const catalog = await prisma.exercise.findMany({
    where: {
      id: { not: current.id },
      OR: coachUserId
        ? [{ isSystem: true }, { coachUserId }]
        : [{ isSystem: true }],
      ...(muscles ? { primaryMuscle: { in: muscles } } : {}),
    },
    select: { id: true, name: true, primaryMuscle: true, equipment: true },
    orderBy: { name: "asc" },
    take: 250,
  });

  const selected = selectSwapSuggestions(args.gym, current, catalog);
  const assisted = await rankWithAssistant(args.gym, current, selected);
  const merged = mergePlaybookSuggestions(
    args.gym,
    current,
    catalog,
    assisted.ranked ?? selected.slice(0, 4),
    movementFamily(current.name),
  );
  const suggestions = mergeAssistantIdeas(
    args.gym,
    current,
    catalog,
    merged,
    assisted.ideas,
  );
  return {
    ok: true as const,
    gym: args.gym,
    current: {
      id: current.id,
      name: current.name,
      equipment: current.equipment,
      primaryMuscle: current.primaryMuscle,
    },
    suggestions,
  };
}

async function resolveOrCreateSwapExercise(args: {
  name: string;
  gym: GymEquipmentProfile;
  muscle: string | null;
  coachUserId: string | null;
  clientUserId: string;
}) {
  const name = args.name.trim().slice(0, 80);
  const sourceId = `swap:${args.coachUserId ?? args.clientUserId}:${slugSwapName(name)}`;
  const existing = await prisma.exercise.findFirst({
    where: {
      OR: [
        { source: "client_swap", sourceId },
        ...(args.coachUserId
          ? [{ coachUserId: args.coachUserId, name: { equals: name, mode: "insensitive" as const } }]
          : []),
        { isSystem: true, name: { equals: name, mode: "insensitive" as const } },
      ],
    },
    select: { id: true },
  });
  if (existing) return existing;

  return prisma.exercise.create({
    data: {
      name,
      primaryMuscle: args.muscle,
      equipment: gymEquipmentLabel(args.gym),
      coachUserId: args.coachUserId,
      isSystem: false,
      source: "client_swap",
      sourceId,
      objective: "hypertrophy",
      difficulty: "beginner",
    },
    select: { id: true },
  });
}

export async function applySessionExerciseSwap(args: {
  clientUserId: string;
  sessionId: string;
  wseId: string;
  swapExerciseId?: string;
  swapName?: string;
  gym?: string;
  swapReason?: string;
}) {
  const session = await prisma.workoutSession.findFirst({
    where: { id: args.sessionId, clientUserId: args.clientUserId },
    select: { id: true, workoutTemplate: { select: { coachUserId: true } } },
  });
  if (!session) return { ok: false as const, error: "Sesión no encontrada", status: 404 as const };

  const wse = await prisma.workoutSessionExercise.findFirst({
    where: { id: args.wseId, workoutSessionId: args.sessionId },
    select: {
      id: true,
      performedExercise: { select: { primaryMuscle: true } },
    },
  });
  if (!wse) return { ok: false as const, error: "Ejercicio de sesión no encontrado", status: 404 as const };

  let coachUserId = session.workoutTemplate?.coachUserId ?? null;
  if (!coachUserId) {
    const link = await prisma.coachClient.findFirst({
      where: { clientUserId: args.clientUserId, status: "active" },
      select: { coachUserId: true },
    });
    coachUserId = link?.coachUserId ?? null;
  }

  let exerciseId = args.swapExerciseId?.trim() || "";
  const swapName = args.swapName?.trim() ?? "";
  if (!exerciseId && swapName) {
    const gym = args.gym && isGymProfile(args.gym) ? args.gym : "free_weights";
    const created = await resolveOrCreateSwapExercise({
      name: swapName,
      gym,
      muscle: wse.performedExercise.primaryMuscle,
      coachUserId,
      clientUserId: args.clientUserId,
    });
    exerciseId = created.id;
  }
  if (!exerciseId) return { ok: false as const, error: "Elegí un reemplazo", status: 400 as const };

  const exercise = await prisma.exercise.findUnique({
    where: { id: exerciseId },
    select: { id: true, name: true, primaryMuscle: true, media: { take: 1, select: { url: true } } },
  });
  if (!exercise) return { ok: false as const, error: "Ejercicio no encontrado", status: 404 as const };

  const updated = await prisma.workoutSessionExercise.update({
    where: { id: wse.id },
    data: {
      performedExerciseId: exercise.id,
      swapReason: args.swapReason ?? (swapName ? "playbook_swap" : "client_swap"),
    },
  });

  return {
    ok: true as const,
    id: updated.id,
    exercise: {
      id: exercise.id,
      name: exercise.name,
      primaryMuscle: exercise.primaryMuscle,
      thumbnailUrl: exercise.media[0]?.url ?? null,
    },
  };
}
