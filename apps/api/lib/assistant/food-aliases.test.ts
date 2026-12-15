import { describe, expect, it } from "vitest";
import { catalogMatchesQuery, expandFoodQuery, searchNeedlesFor } from "./food-aliases";

describe("expandFoodQuery", () => {
  it("fixes common typos and vernacular", () => {
    expect(expandFoodQuery("pechucga")).toBe("pechuga");
    expect(expandFoodQuery("suprema de pollo")).toBe("pechuga de pollo");
    expect(expandFoodQuery("pimiento verde")).toBe("morron");
    expect(expandFoodQuery("2 bananas")).toBe("2 banana");
    expect(expandFoodQuery("yogurt griego")).toBe("yogur griego");
  });
});

describe("catalogMatchesQuery", () => {
  const pechuga = "pechuga de pollo pollo suprema";
  const milanesa = "milanesa de pollo suprema milanesa";

  it("matches a longer spoken name against catalog aliases", () => {
    expect(catalogMatchesQuery(pechuga, "suprema de pollo")).toBe(true);
    expect(catalogMatchesQuery(milanesa, "suprema de pollo")).toBe(false);
    expect(catalogMatchesQuery(pechuga, "pechucga")).toBe(true);
  });
});

describe("searchNeedlesFor", () => {
  it("adds the expanded name and useful tokens", () => {
    expect(searchNeedlesFor("pechucga")).toEqual(["pechuga"]);
    expect(searchNeedlesFor("suprema de pollo")).toContain("pechuga");
    expect(searchNeedlesFor("suprema de pollo")).toContain("pollo");
  });
});
