import type { Ingredient } from "./types";

// Ingredients that make a dish non-halal. "Wine vinegar" and "cider vinegar" are
// allowed by most scholars, so vinegar is stripped before matching.
const NON_HALAL =
  /\b(pork|bacon|ham|hams|lard|prosciutto|pancetta|chorizo|salami|pepperoni|gammon|guanciale|wine|beer|ale|stout|rum|brandy|cognac|sherry|whisky|whiskey|vodka|gin|bourbon|liqueur|kirsch|marsala|madeira|port|sake|mirin|gelatine|gelatin)\b/i;

export function isHalal(category: string | null, ingredients: Ingredient[]): boolean {
  if (category?.toLowerCase() === "pork") return false;
  return !ingredients.some((ing) => {
    const text = `${ing.name} ${ing.measure}`.replace(/\b\w+\s+vinegar\b/gi, "");
    return NON_HALAL.test(text);
  });
}
