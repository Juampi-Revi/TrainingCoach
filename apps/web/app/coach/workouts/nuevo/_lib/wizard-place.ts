export type PlaceQuery = {
  get: (name: string) => string | null;
};

export function parsePlaceQuery(params: PlaceQuery): {
  planId: string | null;
  weekNumber: number;
  day: number;
} {
  const planId = params.get("planId")?.trim() || null;
  const weekRaw = Number(params.get("week"));
  const dayRaw = Number(params.get("day"));
  return {
    planId,
    weekNumber: Number.isInteger(weekRaw) && weekRaw >= 1 ? weekRaw : 1,
    day: Number.isInteger(dayRaw) && dayRaw >= 0 ? dayRaw : 0,
  };
}
