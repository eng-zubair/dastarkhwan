import { describe, expect, it, vi } from "vitest";
import { fakeMealDb, rawMeal } from "../../test/mealdb-fixtures";
import { explore, getRecipe, resolveIngredient, searchByName, thumb } from "./mealdb";

const INGREDIENT_LIST = {
  meals: [
    "Chicken", "Chicken Breast", "Chicken Thighs", "Chicken Stock", "Chicken Stock Cube",
    "Chicken Liver", "Potatoes", "Sweet Potatoes", "Potato Starch", "Red Potatoes", "Yogurt",
    "Greek Yogurt", "Eggs", "Tomatoes",
  ].map((strIngredient) => ({ strIngredient })),
};

describe("getRecipe", () => {
  it("normalises a TheMealDB meal", async () => {
    fakeMealDb({
      "lookup.php?i=1": {
        meals: [
          rawMeal("1", " Chicken Handi ", {
            category: "Chicken",
            area: "India",
            tags: "Curry, Spicy,",
            ingredients: [["Chicken", "1kg"], ["Yogurt", " 1 cup "]],
            instructions: "STEP 1\r\n1. Heat the oil.\r\n\r\nStep 2: Add chicken and cook 10 minutes.\r\n- Serve.",
          }),
        ],
      },
    });
    const r = await getRecipe("1");
    expect(r).toMatchObject({
      id: "1",
      title: "Chicken Handi",
      category: "Chicken",
      area: "India",
      tags: ["Curry", "Spicy"],
      youtube: null,
      source: null,
      halal: true,
      ingredients: [
        { name: "Chicken", measure: "1kg" },
        { name: "Yogurt", measure: "1 cup" },
      ],
    });
    expect(r?.steps).toEqual(["Heat the oil.", "Add chicken and cook 10 minutes.", "Serve."]);
  });

  it("marks recipes with pork as not halal", async () => {
    fakeMealDb({
      "lookup.php?i=2": { meals: [rawMeal("2", "Carbonara", { ingredients: [["Pancetta", "100g"]] })] },
    });
    expect((await getRecipe("2"))?.halal).toBe(false);
  });

  it("returns null for unknown or non-numeric ids without calling the API for bad ids", async () => {
    const fetchMock = fakeMealDb({});
    expect(await getRecipe("999")).toBeNull();
    fetchMock.mockClear();
    expect(await getRecipe("ai-chicken-karahi")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("throws when TheMealDB is down", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 503 })));
    await expect(getRecipe("1")).rejects.toThrow(/503/);
  });
});

describe("searchByName", () => {
  it("treats TheMealDB's string 'no results' answer as empty", async () => {
    fakeMealDb({ "search.php?s=xyz": { meals: "Invalid ID" } });
    expect(await searchByName("xyz")).toEqual([]);
  });
});

describe("resolveIngredient", () => {
  it("prefers exact and plural spellings", async () => {
    fakeMealDb({ "list.php?i=list": INGREDIENT_LIST });
    expect(await resolveIngredient("potato", 1)).toEqual(["Potatoes"]);
    expect(await resolveIngredient("egg", 1)).toEqual(["Eggs"]);
  });

  it("includes cuts and varieties but not stock, cubes, liver, starch or sweet potatoes", async () => {
    fakeMealDb({ "list.php?i=list": INGREDIENT_LIST });
    expect(await resolveIngredient("chicken", 8)).toEqual(["Chicken", "Chicken Breast", "Chicken Thighs"]);
    expect(await resolveIngredient("potato", 8)).toEqual(["Potatoes", "Red Potatoes"]);
  });

  it("still finds a derived ingredient when the user asks for it", async () => {
    fakeMealDb({ "list.php?i=list": INGREDIENT_LIST });
    expect(await resolveIngredient("sweet potato", 8)).toContain("Sweet Potatoes");
  });

  it("returns nothing for blank input", async () => {
    fakeMealDb({ "list.php?i=list": INGREDIENT_LIST });
    expect(await resolveIngredient("  ")).toEqual([]);
  });
});

describe("explore", () => {
  it("falls back to an ingredient search when a name search finds nothing", async () => {
    fakeMealDb({
      "list.php?i=list": INGREDIENT_LIST,
      "filter.php?i=potatoes": { meals: [{ idMeal: "7" }] },
      "lookup.php?i=7": { meals: [rawMeal("7", "Aloo Gobi", { category: "Vegetarian" })] },
    });
    const results = await explore({ q: "potato" });
    expect(results.map((r) => r.title)).toEqual(["Aloo Gobi"]);
  });
});

describe("thumb", () => {
  it("adds TheMealDB's size suffix only to TheMealDB images", () => {
    expect(thumb("https://www.themealdb.com/images/a.jpg", "small")).toBe("https://www.themealdb.com/images/a.jpg/small");
    expect(thumb("https://example.com/a.jpg")).toBe("https://example.com/a.jpg");
    expect(thumb(null)).toBeNull();
  });
});
