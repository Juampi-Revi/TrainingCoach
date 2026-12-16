import type { ExerciseSwapSuggestion, GymEquipmentProfile } from "./exercise-swap.service";

type CatalogRow = {
  id: string;
  name: string;
  primaryMuscle: string | null;
  equipment: string | null;
};

type PlaybookIdea = {
  name: string;
  equipment: string;
  gym: GymEquipmentProfile;
  reason: string;
};

const GYM_EQUIP: Record<GymEquipmentProfile, string> = {
  free_weights: "Peso libre",
  machines: "Máquina",
  bodyweight: "Peso corporal",
  cable: "Polea",
  bands: "Bandas",
};

const BY_FAMILY: Record<string, PlaybookIdea[]> = {
  squat: [
    { name: "Sentadilla goblet", equipment: "Mancuernas", gym: "free_weights", reason: "El reemplazo clásico de prensa si no hay máquina" },
    { name: "Sentadilla con barra", equipment: "Barra", gym: "free_weights", reason: "Mismo patrón de sentadilla con barra" },
    { name: "Sentadilla búlgara", equipment: "Mancuernas", gym: "free_weights", reason: "Unilateral, poco espacio, mismo estímulo de piernas" },
    { name: "Sentadilla en Smith", equipment: "Máquina", gym: "machines", reason: "Si hay Smith y no prensa" },
    { name: "Sentadilla peso corporal", equipment: "Peso corporal", gym: "bodyweight", reason: "Mismo patrón sin equipo" },
    { name: "Sentadilla con banda", equipment: "Bandas", gym: "bands", reason: "Mismo patrón con banda" },
    { name: "Sentadilla en polea", equipment: "Polea", gym: "cable", reason: "Goblet con polea baja si no hay mancuernas" },
  ],
  hinge: [
    { name: "Peso muerto rumano con mancuernas", equipment: "Mancuernas", gym: "free_weights", reason: "Bisagra de cadera sin máquina femoral" },
    { name: "Peso muerto rumano con barra", equipment: "Barra", gym: "free_weights", reason: "Mismo hinge con barra" },
    { name: "Hip thrust con barra", equipment: "Barra", gym: "free_weights", reason: "Glúteo/isquio si no hay femoral" },
    { name: "Puente de glúteos", equipment: "Peso corporal", gym: "bodyweight", reason: "Hinge en el suelo" },
    { name: "Peso muerto con banda", equipment: "Bandas", gym: "bands", reason: "Hinge con banda" },
    { name: "Pull through en polea", equipment: "Polea", gym: "cable", reason: "Hinge en polea baja" },
  ],
  thrust: [
    { name: "Hip thrust con barra", equipment: "Barra", gym: "free_weights", reason: "Clásico si no hay máquina de glúteos" },
    { name: "Hip thrust con mancuerna", equipment: "Mancuernas", gym: "free_weights", reason: "Misma extensión de cadera" },
    { name: "Puente de glúteos", equipment: "Peso corporal", gym: "bodyweight", reason: "Sin equipo" },
  ],
  lunge: [
    { name: "Zancadas caminando", equipment: "Mancuernas", gym: "free_weights", reason: "Unilateral de piernas con poco espacio" },
    { name: "Sentadilla búlgara", equipment: "Mancuernas", gym: "free_weights", reason: "Más estable que zancada si el gym está lleno" },
    { name: "Zancada estática peso corporal", equipment: "Peso corporal", gym: "bodyweight", reason: "Mismo patrón sin carga" },
  ],
  flat_press: [
    { name: "Press banca con mancuernas", equipment: "Mancuernas", gym: "free_weights", reason: "Press horizontal si no hay máquina o barra" },
    { name: "Press banca con barra", equipment: "Barra", gym: "free_weights", reason: "Press plano clásico" },
    { name: "Flexiones", equipment: "Peso corporal", gym: "bodyweight", reason: "Press horizontal en el suelo" },
    { name: "Press en polea de pie", equipment: "Polea", gym: "cable", reason: "Press si solo hay polea" },
    { name: "Press con banda", equipment: "Bandas", gym: "bands", reason: "Press con banda anclada" },
  ],
  incline_press: [
    { name: "Press inclinado con mancuernas", equipment: "Mancuernas", gym: "free_weights", reason: "Pecho superior sin máquina" },
    { name: "Press inclinado con barra", equipment: "Barra", gym: "free_weights", reason: "Mismo ángulo con barra" },
    { name: "Flexiones declinadas", equipment: "Peso corporal", gym: "bodyweight", reason: "Pies elevados, mismo ángulo" },
  ],
  fly: [
    { name: "Aperturas con mancuernas", equipment: "Mancuernas", gym: "free_weights", reason: "El reemplazo de pec deck / crossover" },
    { name: "Aperturas en polea", equipment: "Polea", gym: "cable", reason: "Mismo aislamiento de pecho" },
    { name: "Aperturas con banda", equipment: "Bandas", gym: "bands", reason: "Apertura sin mancuernas" },
  ],
  ohp: [
    { name: "Press militar con mancuernas", equipment: "Mancuernas", gym: "free_weights", reason: "Press vertical si no hay máquina de hombros" },
    { name: "Press militar con barra", equipment: "Barra", gym: "free_weights", reason: "Press de pie clásico" },
    { name: "Pike push-up", equipment: "Peso corporal", gym: "bodyweight", reason: "Press vertical en el suelo" },
  ],
  row: [
    { name: "Remo con mancuerna a una mano", equipment: "Mancuernas", gym: "free_weights", reason: "Remo si no hay máquina ni polea" },
    { name: "Remo con barra", equipment: "Barra", gym: "free_weights", reason: "Remo bilateral con barra" },
    { name: "Remo invertido", equipment: "Peso corporal", gym: "bodyweight", reason: "Remo colgado de una barra" },
    { name: "Remo en polea baja", equipment: "Polea", gym: "cable", reason: "Remo sentado si hay polea" },
  ],
  vertical_pull: [
    { name: "Dominadas", equipment: "Peso corporal", gym: "bodyweight", reason: "El reemplazo de jalón al pecho" },
    { name: "Dominadas asistidas con banda", equipment: "Bandas", gym: "bands", reason: "Jalón vertical si no llegás a la dominada" },
    { name: "Remo invertido", equipment: "Peso corporal", gym: "bodyweight", reason: "Si no hay barra de dominadas alta" },
    { name: "Pullover con mancuerna", equipment: "Mancuernas", gym: "free_weights", reason: "Dorsal sin jalón" },
  ],
  curl: [
    { name: "Curl martillo con mancuernas", equipment: "Mancuernas", gym: "free_weights", reason: "Curl si no hay máquina ni polea" },
    { name: "Curl con barra", equipment: "Barra", gym: "free_weights", reason: "Curl bilateral" },
    { name: "Curl en polea", equipment: "Polea", gym: "cable", reason: "Curl si hay polea baja" },
  ],
  leg_curl: [
    { name: "Curl femoral boca abajo con mancuerna", equipment: "Mancuernas", gym: "free_weights", reason: "Acostado, mancuerna o disco entre los pies, flexioná rodillas" },
    { name: "Curl femoral boca abajo con disco", equipment: "Disco", gym: "free_weights", reason: "Boca abajo, disco apoyado en los gemelos, mismo curl de isquios" },
    { name: "Peso muerto rumano con mancuernas", equipment: "Mancuernas", gym: "free_weights", reason: "Isquios sin máquina, bisagra de cadera" },
    { name: "Nordic curl asistido", equipment: "Peso corporal", gym: "bodyweight", reason: "Curl de isquios con pies anclados, bajá lento" },
    { name: "Curl femoral acostado con banda", equipment: "Bandas", gym: "bands", reason: "Banda en los tobillos, mismo curl en el piso" },
    { name: "Curl femoral en polea baja", equipment: "Polea", gym: "cable", reason: "Tumbado o de pie, polea al tobillo" },
    { name: "Puente de glúteos", equipment: "Peso corporal", gym: "bodyweight", reason: "Cadena posterior si no hay curl" },
  ],
  leg_ext: [
    { name: "Sentadilla goblet", equipment: "Mancuernas", gym: "free_weights", reason: "Cuádriceps si no hay silla de extensión" },
    { name: "Zancadas", equipment: "Mancuernas", gym: "free_weights", reason: "Cuádriceps unilateral" },
    { name: "Sentadilla sissy peso corporal", equipment: "Peso corporal", gym: "bodyweight", reason: "Aislamiento de cuádriceps" },
  ],
  triceps: [
    { name: "Press francés con mancuernas", equipment: "Mancuernas", gym: "free_weights", reason: "Extensión de tríceps sin polea" },
    { name: "Fondos en banco", equipment: "Peso corporal", gym: "bodyweight", reason: "Tríceps con un banco" },
    { name: "Extensión de tríceps en polea", equipment: "Polea", gym: "cable", reason: "Clásico de polea alta" },
  ],
  raise: [
    { name: "Elevaciones laterales con mancuernas", equipment: "Mancuernas", gym: "free_weights", reason: "Hombro lateral sin máquina" },
    { name: "Elevaciones laterales con banda", equipment: "Bandas", gym: "bands", reason: "Mismo aislamiento" },
  ],
  core: [
    { name: "Plancha", equipment: "Peso corporal", gym: "bodyweight", reason: "Core sin máquina" },
    { name: "Dead bug", equipment: "Peso corporal", gym: "bodyweight", reason: "Core en el suelo" },
    { name: "Pallof press", equipment: "Polea", gym: "cable", reason: "Anti-rotación en polea" },
  ],
};

const BY_MUSCLE: Record<string, PlaybookIdea[]> = {
  chest: BY_FAMILY.flat_press ?? [],
  back: BY_FAMILY.row ?? [],
  legs: BY_FAMILY.squat ?? [],
  glutes: BY_FAMILY.thrust ?? [],
  shoulders: BY_FAMILY.ohp ?? [],
  biceps: BY_FAMILY.curl ?? [],
  triceps: BY_FAMILY.triceps ?? [],
  core: BY_FAMILY.core ?? [],
};

export function normalizeSwapName(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function namesMatch(a: string, b: string): boolean {
  const left = normalizeSwapName(a);
  const right = normalizeSwapName(b);
  if (!left || !right) return false;
  if (left === right) return true;
  const tokens = right.split(" ").filter((token) => token.length > 2);
  return tokens.length > 0 && tokens.every((token) => left.includes(token));
}

export function findCatalogMatch(name: string, catalog: CatalogRow[]): CatalogRow | null {
  return catalog.find((row) => namesMatch(row.name, name)) ?? null;
}

export function playbookIdeas(
  family: string,
  currentName: string,
  muscle: string | null,
  gym: GymEquipmentProfile,
): PlaybookIdea[] {
  const ideas = [...(BY_FAMILY[family] ?? []), ...(BY_MUSCLE[muscle ?? ""] ?? [])];
  const seen = new Set<string>();
  return ideas.filter((idea) => {
    if (idea.gym !== gym) return false;
    const key = normalizeSwapName(idea.name);
    if (seen.has(key) || namesMatch(currentName, idea.name)) return false;
    seen.add(key);
    return true;
  });
}

export function mergePlaybookSuggestions(
  gym: GymEquipmentProfile,
  current: CatalogRow,
  catalog: CatalogRow[],
  ranked: ExerciseSwapSuggestion[],
  family: string,
  limit = 6,
): ExerciseSwapSuggestion[] {
  const used = new Set(ranked.map((row) => normalizeSwapName(row.name)));
  used.add(normalizeSwapName(current.name));
  const extra: ExerciseSwapSuggestion[] = [];

  for (const idea of playbookIdeas(family, current.name, current.primaryMuscle, gym)) {
    if (ranked.length + extra.length >= limit) break;
    if ([...used].some((name) => name === normalizeSwapName(idea.name))) continue;
    const match = findCatalogMatch(idea.name, catalog);
    if (match) {
      if (ranked.some((row) => row.exerciseId === match.id)) continue;
      used.add(normalizeSwapName(match.name));
      extra.push({
        exerciseId: match.id,
        name: match.name,
        primaryMuscle: match.primaryMuscle ?? current.primaryMuscle,
        equipment: match.equipment ?? idea.equipment,
        reason: idea.reason,
        inCatalog: true,
      });
      continue;
    }
    used.add(normalizeSwapName(idea.name));
    extra.push({
      exerciseId: null,
      name: idea.name,
      primaryMuscle: current.primaryMuscle,
      equipment: idea.equipment || GYM_EQUIP[gym],
      reason: idea.reason,
      inCatalog: false,
    });
  }

  return [...ranked, ...extra].slice(0, limit);
}

export function slugSwapName(name: string): string {
  return normalizeSwapName(name).replace(/\s+/g, "-").slice(0, 80);
}

export function gymEquipmentLabel(gym: GymEquipmentProfile): string {
  return GYM_EQUIP[gym];
}

export type AssistantIdea = {
  name: string;
  equipment: string | null;
  reason: string;
};

function readString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export function parseAssistantSwapJson(text: string): {
  catalog: { id: string; reason?: string }[];
  ideas: AssistantIdea[];
} | null {
  const objectMatch = text.match(/\{[\s\S]*\}/);
  const arrayMatch = text.match(/\[[\s\S]*\]/);
  const raw = objectMatch?.[0] ?? arrayMatch?.[0];
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    const catalog: { id: string; reason?: string }[] = [];
    const ideas: AssistantIdea[] = [];
    const rows = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === "object" && "catalog" in parsed && Array.isArray((parsed as { catalog: unknown }).catalog)
        ? (parsed as { catalog: unknown[] }).catalog
        : [];
    for (const item of rows) {
      if (!item || typeof item !== "object") continue;
      const rec = item as { id?: unknown; reason?: unknown };
      const id = readString(rec.id);
      if (!id) continue;
      catalog.push({ id, reason: readString(rec.reason) ?? undefined });
    }
    const ideaRows = parsed && typeof parsed === "object" && "ideas" in parsed && Array.isArray((parsed as { ideas: unknown }).ideas)
      ? (parsed as { ideas: unknown[] }).ideas
      : [];
    for (const item of ideaRows) {
      if (!item || typeof item !== "object") continue;
      const rec = item as { name?: unknown; equipment?: unknown; reason?: unknown };
      const name = readString(rec.name);
      if (!name) continue;
      ideas.push({
        name: name.slice(0, 80),
        equipment: readString(rec.equipment),
        reason: (readString(rec.reason) ?? "Reemplazo con el equipo que tenés hoy").slice(0, 120),
      });
    }
    if (catalog.length === 0 && ideas.length === 0) return null;
    return { catalog, ideas };
  } catch {
    return null;
  }
}

export function mergeAssistantIdeas(
  gym: GymEquipmentProfile,
  current: CatalogRow,
  catalog: CatalogRow[],
  existing: ExerciseSwapSuggestion[],
  ideas: AssistantIdea[],
  limit = 6,
): ExerciseSwapSuggestion[] {
  const used = new Set(existing.map((row) => normalizeSwapName(row.name)));
  used.add(normalizeSwapName(current.name));
  const extra: ExerciseSwapSuggestion[] = [];
  for (const idea of ideas) {
    if (existing.length + extra.length >= limit) break;
    if (used.has(normalizeSwapName(idea.name))) continue;
    const match = findCatalogMatch(idea.name, catalog);
    if (match) {
      if (existing.some((row) => row.exerciseId === match.id)) continue;
      used.add(normalizeSwapName(match.name));
      extra.push({
        exerciseId: match.id,
        name: match.name,
        primaryMuscle: match.primaryMuscle ?? current.primaryMuscle,
        equipment: match.equipment ?? idea.equipment,
        reason: idea.reason,
        inCatalog: true,
      });
      continue;
    }
    used.add(normalizeSwapName(idea.name));
    extra.push({
      exerciseId: null,
      name: idea.name,
      primaryMuscle: current.primaryMuscle,
      equipment: idea.equipment || GYM_EQUIP[gym],
      reason: idea.reason,
      inCatalog: false,
    });
  }
  return [...existing, ...extra].slice(0, limit);
}
