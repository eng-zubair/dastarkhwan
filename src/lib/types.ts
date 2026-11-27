export type Ingredient = {
  name: string;
  measure: string;
};

export type Recipe = {
  id: string;
  title: string;
  image: string | null;
  category: string | null;
  area: string | null;
  tags: string[];
  youtube: string | null;
  source: string | null;
  ingredients: Ingredient[];
  steps: string[];
  halal: boolean;
  /** True when the recipe was written by Gemini rather than taken from TheMealDB. */
  aiGenerated?: boolean;
  /** True when TheMealDB's method was missing or too thin, so Gemini wrote the steps. */
  aiSteps?: boolean;
  description?: string;
  totalTime?: string;
  servings?: number;
  /** Where an AI recipe's picture came from, so the page can credit it. */
  photo?: RecipePhoto;
};

/**
 * An AI recipe's picture: a similar dish's photo from Wikipedia (credited), or, when none is
 * found, the picture of the recipe's category.
 */
export type RecipePhoto =
  | { source: "wikipedia"; article: string; articleUrl: string; fileUrl: string }
  | { source: "category"; label: string };

export type RecipeSummary = Pick<
  Recipe,
  "id" | "title" | "image" | "category" | "area" | "halal" | "aiGenerated"
>;

export type Category = {
  name: string;
  image: string;
  description: string;
};

export type ChefResponse = {
  reply: string;
  /** "gemini" when the reply came from the model, "basic" for the keyword fallback. */
  engine: "gemini" | "basic";
  recipes: RecipeSummary[];
  aiRecipe: Recipe | null;
};

export function toSummary(r: Recipe): RecipeSummary {
  return {
    id: r.id,
    title: r.title,
    image: r.image,
    category: r.category,
    area: r.area,
    halal: r.halal,
    aiGenerated: r.aiGenerated,
  };
}
