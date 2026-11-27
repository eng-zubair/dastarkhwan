import { describe, expect, it } from "vitest";
import { formatQuantity, scaleMeasure } from "./measure";

describe("formatQuantity", () => {
  it.each([
    [1, "1"],
    [0.5, "½"],
    [0.25, "¼"],
    [1.5, "1½"],
    [2 / 3, "⅔"],
    [2.75, "2¾"],
    [12.4, "12"],
    [0.98, "1"],
    [3.02, "3"],
  ])("%s -> %s", (n, out) => {
    expect(formatQuantity(n)).toBe(out);
  });

  it("snaps to the nearest kitchen fraction", () => {
    expect(formatQuantity(1.18)).toBe("1⅛");
    expect(formatQuantity(0.45)).toBe("½");
  });
});

describe("scaleMeasure", () => {
  it("returns the measure unchanged at 1x", () => {
    expect(scaleMeasure("2 cups", 1)).toBe("2 cups");
    expect(scaleMeasure("1 1/2 cups", 1)).toBe("1 1/2 cups");
  });

  it("shows TheMealDB's decimal quantities as kitchen fractions even at 1x ('0.5 Salt' -> '½')", () => {
    expect(scaleMeasure("0.5", 1)).toBe("½");
    expect(scaleMeasure("0.25 tsp", 1)).toBe("¼ tsp");
    expect(scaleMeasure("1.5 cups", 1)).toBe("1½ cups");
    expect(scaleMeasure(".75 cup", 1)).toBe("¾ cup");
  });

  it.each([
    ["2 cups", 2, "4 cups"],
    ["1 1/2 cups", 2, "3 cups"],
    ["½ tsp", 2, "1 tsp"],
    ["1½ tbsp", 2, "3 tbsp"],
    ["400g", 0.5, "200g"],
    ["2-3 cloves", 2, "4-6 cloves"],
    ["3/4 cup", 0.5, "⅜ cup"],
    ["1 tsp", 3, "3 tsp"],
  ])("%s x%s -> %s", (measure, factor, out) => {
    expect(scaleMeasure(measure, factor)).toBe(out);
  });

  it.each(["To taste", "Pinch", "", "A handful"])("leaves %j alone because it has no number", (measure) => {
    expect(scaleMeasure(measure, 2)).toBe(measure);
  });

  it("does not crash on a zero denominator", () => {
    expect(scaleMeasure("1/0 cup", 2)).toBe("1/0 cup");
  });
});
