import { describe, expect, it } from "vitest";
import {
  classifyEquipment,
  defaultGymFor,
  movementFamily,
  movementHints,
  scoreCandidate,
  selectSwapSuggestions,
} from "./exercise-swap.service";

describe("exercise swap matching", () => {
  it("classifies machines vs free weights", () => {
    expect(classifyEquipment("Máquina", "Prensa 45°")).toBe("machines");
    expect(classifyEquipment("Barra", "Sentadilla Libre")).toBe("free_weights");
    expect(classifyEquipment("Mancuernas", "Press Inclinado")).toBe("free_weights");
    expect(classifyEquipment("Peso corporal", "Dominadas")).toBe("bodyweight");
    expect(classifyEquipment("Polea", "Jalón al pecho")).toBe("cable");
  });

  it("defaults a machine exercise to free weights", () => {
    expect(defaultGymFor("Máquina", "Extensión de Cuádriceps")).toBe("free_weights");
  });

  it("scores same-muscle free-weight replacements over machines", () => {
    const current = { id: "1", name: "Prensa 45°", primaryMuscle: "legs", equipment: "Máquina" };
    const squat = { id: "2", name: "Sentadilla Libre", primaryMuscle: "legs", equipment: "Barra" };
    const curl = { id: "3", name: "Curl bíceps", primaryMuscle: "biceps", equipment: "Mancuernas" };
    expect(scoreCandidate("free_weights", current, squat)).toBeGreaterThan(
      scoreCandidate("free_weights", current, curl),
    );
  });

  it("returns free-weight leg options for a machine squat", () => {
    const current = { id: "1", name: "Prensa 45°", primaryMuscle: "legs", equipment: "Máquina" };
    const suggestions = selectSwapSuggestions("free_weights", current, [
      current,
      { id: "2", name: "Sentadilla Libre", primaryMuscle: "legs", equipment: "Barra" },
      { id: "3", name: "Zancada Caminando", primaryMuscle: "legs", equipment: "Mancuernas" },
      { id: "4", name: "Press de Banca", primaryMuscle: "chest", equipment: "Barra" },
    ]);
    expect(suggestions.map((row) => row.name)).toEqual(["Sentadilla Libre", "Zancada Caminando"]);
    expect(suggestions[0]?.reason).toMatch(/piernas/i);
  });

  it("detects squat vs press patterns", () => {
    expect(movementHints("Prensa 45°")).toContain("squat");
    expect(movementHints("Press de Banca")).toContain("press");
  });

  it("treats curl de isquios as a hamstring curl, not a biceps curl", () => {
    expect(movementFamily("Curl de isquios en máquina")).toBe("leg_curl");
    expect(movementHints("Curl de isquios")).toContain("leg_curl");
    expect(movementHints("Curl de isquios")).not.toContain("curl");
  });

  it("does not recommend four clones of the same press", () => {
    const current = { id: "1", name: "Press de Banca", primaryMuscle: "chest", equipment: "Barra" };
    const suggestions = selectSwapSuggestions("free_weights", current, [
      current,
      { id: "2", name: "Barbell Bench Press", primaryMuscle: "chest", equipment: "Barra" },
      { id: "3", name: "Bench Press", primaryMuscle: "chest", equipment: "Barra" },
      { id: "4", name: "Press Banca con Barra", primaryMuscle: "chest", equipment: "Barra" },
      { id: "5", name: "Press Inclinado con Mancuernas", primaryMuscle: "chest", equipment: "Mancuernas" },
      { id: "6", name: "Aperturas con Mancuernas", primaryMuscle: "chest", equipment: "Mancuernas" },
      { id: "7", name: "Curl bíceps", primaryMuscle: "biceps", equipment: "Mancuernas" },
    ]);
    const names = suggestions.map((row) => row.name);
    expect(names).toContain("Press Inclinado con Mancuernas");
    expect(names).toContain("Aperturas con Mancuernas");
    expect(names).not.toContain("Curl bíceps");
    expect(names.filter((name) => /bench press|press banca|barbell bench/i.test(name)).length).toBeLessThanOrEqual(1);
  });
});
