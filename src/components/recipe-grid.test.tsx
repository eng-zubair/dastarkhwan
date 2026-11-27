// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { halalStore, savedStore } from "@/lib/store";
import { summary } from "../../test/recipes";
import { RecipeGrid } from "./recipe-grid";

const recipes = [
  summary("1", "Chicken Handi"),
  summary("2", "Pork Vindaloo", { halal: false }),
  summary("3", "Ai Karahi", { aiGenerated: true }),
];

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("RecipeGrid", () => {
  it("hides non-halal recipes while the halal filter is on, and says so", () => {
    render(<RecipeGrid recipes={recipes} />);
    expect(screen.getByText("Chicken Handi")).toBeInTheDocument();
    expect(screen.queryByText("Pork Vindaloo")).not.toBeInTheDocument();
    expect(screen.getByText("1 non-halal recipe hidden by the Halal filter.")).toBeInTheDocument();
  });

  it("shows everything, with a 'Not halal' badge, when the filter is off", () => {
    render(<RecipeGrid recipes={recipes} />);
    act(() => halalStore.set(false));
    expect(screen.getByText("Pork Vindaloo")).toBeInTheDocument();
    expect(screen.getByText("Not halal")).toBeInTheDocument();
  });

  it("explains an empty list caused by the filter", () => {
    render(<RecipeGrid recipes={[recipes[1]]} empty="Nothing here." />);
    expect(screen.getByText("Nothing here.")).toBeInTheDocument();
    expect(screen.getByText(/1 non-halal recipe is hidden/)).toBeInTheDocument();
  });

  it("links database and AI recipes to their own pages", () => {
    render(<RecipeGrid recipes={recipes} />);
    expect(screen.getByRole("link", { name: /Chicken Handi/ })).toHaveAttribute("href", "/recipe/1");
    expect(screen.getByRole("link", { name: /Ai Karahi/ })).toHaveAttribute("href", "/recipe/ai/3");
  });

  it("saves a recipe from its card", () => {
    render(<RecipeGrid recipes={recipes} />);
    fireEvent.click(screen.getByRole("button", { name: "Save Chicken Handi" }));
    expect(savedStore.read().map((r) => r.id)).toEqual(["1"]);
    expect(screen.getByRole("button", { name: "Remove Chicken Handi from saved" })).toHaveAttribute("aria-pressed", "true");
  });
});
