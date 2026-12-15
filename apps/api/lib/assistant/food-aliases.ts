import { normalizeFoodName } from "@/lib/health/macros";

export const DEFAULT_IDEA_QUERIES = [
  "pechuga",
  "huevo",
  "yogur griego",
  "avena",
  "arroz yamani",
  "zapallo",
  "brocoli",
  "palta",
  "atun natural",
  "lentejas",
  "quinoa",
  "ricota",
];

const PHRASES: Array<[string, string]> = [
  ["suprema de pollo", "pechuga de pollo"],
  ["filete de pollo", "pechuga de pollo"],
  ["filet de pollo", "pechuga de pollo"],
  ["pechuga de pavo", "pechuga de pavo"],
  ["yogurt griego", "yogur griego"],
  ["yogur griego", "yogur griego"],
  ["atun al natural", "atun al natural"],
  ["atun en lata", "atun al natural"],
  ["lata de atun", "atun al natural"],
  ["pimiento verde", "morron"],
  ["pimiento rojo", "morron"],
  ["queso muzza", "muzzarella"],
  ["queso muzzarella", "muzzarella"],
  ["pan de molde", "pan lactal"],
  ["feta de pan", "pan lactal"],
  ["fetas de pan", "pan lactal"],
  ["pure de papas", "pure de papa"],
  ["papas fritas", "papas fritas"],
];

const WORDS: Record<string, string> = {
  pechucga: "pechuga",
  pechuga: "pechuga",
  pimiento: "morron",
  pimientos: "morron",
  aji: "morron",
  muzarella: "muzzarella",
  muzzarela: "muzzarella",
  muzza: "muzzarella",
  mozzarella: "muzzarella",
  yogurth: "yogur",
  yogourt: "yogur",
  yogurt: "yogur",
  fiedos: "fideos",
  arros: "arroz",
  platano: "banana",
  platanos: "banana",
  banano: "banana",
  bananas: "banana",
  manzanas: "manzana",
  naranjas: "naranja",
  peras: "pera",
  huevos: "huevo",
  papas: "papa",
  tostadas: "tostada",
  galletitas: "galletitas",
  frutillas: "frutilla",
};

export function expandFoodQuery(query: string): string {
  let text = normalizeFoodName(query);
  if (!text) return "";
  const phrases = [...PHRASES].sort((a, b) => b[0].length - a[0].length);
  for (const [from, to] of phrases) {
    if (text === from || text.includes(from)) text = text.replace(from, to);
  }
  return text
    .split(/\s+/)
    .map((word) => WORDS[word] ?? word)
    .join(" ")
    .trim();
}

export function searchNeedlesFor(query: string): string[] {
  const expanded = expandFoodQuery(query);
  const tokens = expanded.split(/\s+/).filter((token) => token.length >= 4);
  const seen = new Set<string>();
  const needles: string[] = [];
  for (const key of [expanded, ...tokens]) {
    if (!key || seen.has(key)) continue;
    seen.add(key);
    needles.push(key);
  }
  return needles;
}

export function catalogMatchesQuery(nameNormalized: string, query: string): boolean {
  const expanded = expandFoodQuery(query);
  if (!expanded) return false;
  if (nameNormalized.includes(expanded)) return true;
  const tokens = expanded.split(/\s+/).filter((token) => token.length >= 3);
  if (tokens.length === 0) return false;
  return tokens.every((token) => nameNormalized.includes(token));
}

export function rankCatalogMatch(nameNormalized: string, query: string): number {
  const expanded = expandFoodQuery(query);
  if (!expanded) return 0;
  if (nameNormalized === expanded) return 100;
  if (nameNormalized.startsWith(expanded)) return 80;
  if (nameNormalized.includes(expanded)) return 50;
  const tokens = expanded.split(/\s+/).filter((token) => token.length >= 3);
  if (tokens.length === 0) return 0;
  return tokens.filter((token) => nameNormalized.includes(token)).length * 8;
}
