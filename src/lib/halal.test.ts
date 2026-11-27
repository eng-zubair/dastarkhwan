import { describe, expect, it } from "vitest";
import { isHalal } from "./halal";

const ing = (name: string, measure = "") => ({ name, measure });

describe("isHalal", () => {
  it("accepts an ordinary chicken recipe", () => {
    expect(isHalal("Chicken", [ing("Chicken"), ing("Onion"), ing("Yogurt")])).toBe(true);
  });

  it("rejects anything in the Pork category, whatever the ingredients", () => {
    expect(isHalal("Pork", [ing("Onion")])).toBe(false);
    expect(isHalal("pork", [])).toBe(false);
  });

  it.each(["Bacon", "Pork Belly", "Chorizo", "Ham", "Lard", "Prosciutto", "Pepperoni", "Gelatine"])(
    "rejects %s",
    (name) => {
      expect(isHalal("Miscellaneous", [ing("Salt"), ing(name)])).toBe(false);
    },
  );

  it.each(["Red Wine", "Beer", "Brandy", "Dark Rum", "Mirin", "Sake", "Sherry"])("rejects alcohol: %s", (name) => {
    expect(isHalal("Beef", [ing(name)])).toBe(false);
  });

  it("looks at the measure text too", () => {
    expect(isHalal("Beef", [ing("Stock", "1 cup mixed with red wine")])).toBe(false);
  });

  it.each(["Red Wine Vinegar", "White Wine Vinegar", "Sherry Vinegar", "Cider Vinegar", "Rice Vinegar"])(
    "allows vinegar: %s",
    (name) => {
      expect(isHalal("Vegetarian", [ing(name)])).toBe(true);
    },
  );

  it.each(["Ginger", "Kale", "Graham Crackers", "Portobello Mushrooms", "Rumpsteak", "Champagne Grapes"])(
    "does not flag words that only contain a banned word: %s",
    (name) => {
      expect(isHalal("Beef", [ing(name)])).toBe(true);
    },
  );

  it("handles a missing category", () => {
    expect(isHalal(null, [ing("Rice")])).toBe(true);
  });
});
