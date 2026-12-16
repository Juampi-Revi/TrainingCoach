import { describe, expect, it } from "vitest";
import { mergePlaybookSuggestions, namesMatch, parseAssistantSwapJson, playbookIdeas } from "./exercise-swap-playbook";

describe("exercise swap playbook", () => {
  it("suggests goblet squat when the catalog has no free-weight machine replacement", () => {
    const ideas = playbookIdeas("squat", "Prensa 45°", "legs", "free_weights");
    expect(ideas.map((row) => row.name)).toContain("Sentadilla goblet");
  });

  it("attaches a catalog id when the playbook name already exists", () => {
    const current = { id: "1", name: "Prensa 45°", primaryMuscle: "legs", equipment: "Máquina" };
    const merged = mergePlaybookSuggestions(
      "free_weights",
      current,
      [
        current,
        { id: "9", name: "Sentadilla goblet", primaryMuscle: "legs", equipment: "Mancuernas" },
      ],
      [],
      "squat",
    );
    const goblet = merged.find((row) => /goblet/i.test(row.name));
    expect(goblet?.exerciseId).toBe("9");
    expect(goblet?.inCatalog).toBe(true);
  });

  it("keeps an out-of-catalog idea so the student can still pick it", () => {
    const current = { id: "1", name: "Pec Deck", primaryMuscle: "chest", equipment: "Máquina" };
    const merged = mergePlaybookSuggestions("free_weights", current, [current], [], "fly");
    const idea = merged.find((row) => /aperturas/i.test(row.name));
    expect(idea?.inCatalog).toBe(false);
    expect(idea?.exerciseId).toBeNull();
  });

  it("matches close names without requiring the same spelling", () => {
    expect(namesMatch("Sentadilla Goblet", "sentadilla goblet")).toBe(true);
    expect(namesMatch("Press banca con mancuernas", "Press banca con mancuernas")).toBe(true);
  });

  it("recommends a floor weighted hamstring curl when there is no machine", () => {
    const ideas = playbookIdeas("leg_curl", "Curl de isquios en máquina", "legs", "free_weights");
    expect(ideas.map((row) => row.name).join(" ")).toMatch(/boca abajo/i);
  });

  it("reads out-of-catalog ideas from the assistant JSON", () => {
    const parsed = parseAssistantSwapJson(`{
      "catalog": [{"id": "abc", "reason": "mismo patrón"}],
      "ideas": [{"name": "Curl femoral boca abajo con mancuerna", "equipment": "Mancuernas", "reason": "Acostado, pesa entre los pies"}]
    }`);
    expect(parsed?.catalog[0]?.id).toBe("abc");
    expect(parsed?.ideas[0]?.name).toMatch(/boca abajo/i);
  });
});
