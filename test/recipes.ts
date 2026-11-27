import type { Recipe, RecipeSummary } from "@/lib/types";

export function summary(id: string, title: string, over: Partial<RecipeSummary> = {}): RecipeSummary {
  return { id, title, image: null, category: "Chicken", area: "India", halal: true, ...over };
}

export function aiRecipe(id: string, title = id): Recipe {
  return {
    ...summary(id, title),
    tags: [],
    youtube: null,
    source: null,
    ingredients: [],
    steps: [],
    aiGenerated: true,
  };
}
