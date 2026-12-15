export const DAY_LABELS = ["D", "L", "M", "X", "J", "V", "S"];

export function weekContext(weekNumber: number, totalWeeks: number): string {
  if (weekNumber === 1) return "Primera semana — empezá fuerte";
  if (weekNumber === totalWeeks) return "Última semana — cerrá con todo";
  const pct = weekNumber / totalWeeks;
  if (pct < 0.33) return `Semana ${weekNumber} de ${totalWeeks} · estás en el arranque`;
  if (pct < 0.67) return `Semana ${weekNumber} de ${totalWeeks} · estás en la mitad del bloque`;
  return `Semana ${weekNumber} de ${totalWeeks} · falta poco para cerrar`;
}

export function workoutBriefing(w: { tags: string[]; description: string | null; exerciseCount: number | null }): string {
  const parts: string[] = [];
  if (w.tags.length) parts.push(w.tags.join(" · "));
  if (w.description) parts.push(w.description);
  if (w.exerciseCount) parts.push(`${w.exerciseCount} ejercicios`);
  return parts.join(" · ");
}

export type WeekWorkoutLike = {
  title: string;
  session: { id: string; status: string } | null;
};

export function pickHeroWorkout<T extends WeekWorkoutLike>(workouts: T[]): T | null {
  return (
    workouts.find((w) => w.session?.status === "in_progress") ??
    workouts.find((w) => !w.session) ??
    workouts.find((w) => w.session?.status === "partial") ??
    null
  );
}

export function splitWeekWorkouts<T extends WeekWorkoutLike>(workouts: T[]) {
  const hero = pickHeroWorkout(workouts);
  const rest = hero ? workouts.filter((w) => w !== hero) : workouts;
  return {
    hero,
    inProgress: rest.filter((w) => w.session?.status === "in_progress"),
    pending: rest.filter((w) => !w.session),
    partial: rest.filter((w) => w.session?.status === "partial"),
    completed: rest.filter((w) => w.session?.status === "completed"),
  };
}

export function weekIsFullyDone<T extends WeekWorkoutLike>(workouts: T[]): boolean {
  return workouts.length > 0 && workouts.every((w) => w.session?.status === "completed");
}

export function nextWorkoutMessage(
  pending: { title: string }[],
  partial: { title: string }[],
  completed: { title: string }[],
  hero: { title: string } | null = null,
): string {
  if (hero) {
    const after = pending[0] ?? partial[0];
    if (after) return `También: ${after.title}`;
    return `Ahora: ${hero.title}`;
  }
  if (pending[0]) return `Próximo: ${pending[0].title}`;
  if (partial[0]) return `Seguí: ${partial[0].title}`;
  if (completed.length > 0) return "Semana completada — descansá hasta la próxima";
  return "Sin entrenos pendientes";
}

export function todayStrip() {
  const now = new Date();
  const dow = now.getDay(); // 0=Sun
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(now.getDate() - dow + i);
    return { d: DAY_LABELS[i], n: d.getDate(), today: i === dow };
  });
}
