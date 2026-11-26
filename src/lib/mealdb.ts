import "server-only";
import { cacheLife } from "next/cache";
import { isHalal } from "./halal";
import type { Category, Ingredient, Recipe, RecipeSummary } from "./types";
import { toSummary } from "./types";

const BASE = "https://www.themealdb.com/api/json/v1/1";

/** TheMealDB countries that make up the "Desi" collection. TheMealDB has no Pakistani recipes yet. */
export const DESI_AREAS = ["India", "Pakistan", "Bangladesh", "Afghanistan"] as const;

export const FEATURED_AREAS = [
  "India",
  "Afghanistan",
  "Turkey",
  "Saudi Arabia",
  "Morocco",
  "Malaysia",
  "China",
  "Italy",
  "Mexico",
  "Thailand",
  "Japan",
  "Greece",
] as const;

type RawMeal = Record<string, string | null>;
type RawList = { meals: RawMeal[] | null | string };

async function get(path: string): Promise<RawList> {
  const res = await fetch(`${BASE}/${path}`);
  if (!res.ok) throw new Error(`TheMealDB request failed (${res.status})`);
  return res.json();
}

function meals(data: RawList): RawMeal[] {
  // TheMealDB answers "no results" with null, or with a string on some endpoints.
  return Array.isArray(data.meals) ? data.meals : [];
}

function splitSteps(text: string): string[] {
  return text
    .split(/\r?\n+/)
    .map((line) =>
      line
        .replace(/^\s*(step\s*\d+[:.)-]?|\d+[.)]|[-•▢])\s*/i, "")
        .trim(),
    )
    .filter((line) => line.length > 2 && !/^step\s*\d+$/i.test(line));
}

function normalize(raw: RawMeal): Recipe {
  const ingredients: Ingredient[] = [];
  for (let i = 1; i <= 20; i++) {
    const name = raw[`strIngredient${i}`]?.trim();
    if (!name) continue;
    ingredients.push({ name, measure: raw[`strMeasure${i}`]?.trim() ?? "" });
  }
  const category = raw.strCategory || null;
  return {
    id: raw.idMeal!,
    title: raw.strMeal!.trim(),
    image: raw.strMealThumb || null,
    category,
    area: raw.strArea || null,
    tags: raw.strTags ? raw.strTags.split(",").map((t) => t.trim()).filter(Boolean) : [],
    youtube: raw.strYoutube || null,
    source: raw.strSource || null,
    ingredients,
    steps: splitSteps(raw.strInstructions ?? ""),
    halal: isHalal(category, ingredients),
  };
}

export async function getRecipe(id: string): Promise<Recipe | null> {
  "use cache";
  cacheLife("days");
  if (!/^\d+$/.test(id)) return null;
  const [raw] = meals(await get(`lookup.php?i=${id}`));
  return raw ? normalize(raw) : null;
}

export async function searchByName(query: string): Promise<Recipe[]> {
  "use cache";
  cacheLife("days");
  return meals(await get(`search.php?s=${encodeURIComponent(query)}`)).map(normalize);
}

type FilterKind = "i" | "a" | "c";

async function filterIds(kind: FilterKind, value: string): Promise<string[]> {
  "use cache";
  cacheLife("days");
  const key = kind === "i" ? value.trim().toLowerCase().replace(/\s+/g, "_") : value;
  return meals(await get(`filter.php?${kind}=${encodeURIComponent(key)}`)).map((m) => m.idMeal!);
}

/** filter.php returns only id, name and photo, so each hit is looked up (cached) for full data. */
async function hydrate(ids: string[], limit: number): Promise<Recipe[]> {
  const recipes = await Promise.all(ids.slice(0, limit).map((id) => getRecipe(id)));
  return recipes.filter((r): r is Recipe => r !== null);
}

export async function byIngredient(ingredient: string, limit = 24) {
  return hydrate(await filterIds("i", ingredient), limit);
}

export async function byArea(area: string, limit = 24) {
  return hydrate(await filterIds("a", area), limit);
}

export async function byCategory(category: string, limit = 24) {
  return hydrate(await filterIds("c", category), limit);
}

export { filterIds };

async function ingredientNames(): Promise<string[]> {
  "use cache";
  cacheLife("weeks");
  return meals(await get("list.php?i=list")).map((m) => m.strIngredient!).filter(Boolean);
}

const DERIVED =
  /\b(stock|cube|concentrate|bouillon|powder|starch|liver|gravy|granules|extract|essence|sweet)\b/i;

/**
 * Maps a plain ingredient ("potato", "dahi" already translated to "yogurt") to TheMealDB's
 * names ("Potatoes", "Yogurt"), because filter.php only matches its own spelling.
 */
export async function resolveIngredient(name: string, max = 2): Promise<string[]> {
  const want = name.trim().toLowerCase();
  if (!want) return [];
  const forms = new Set([want, `${want}s`, `${want}es`, want.replace(/(es|s)$/, "")]);
  const all = await ingredientNames();
  const exact = all.filter((n) => forms.has(n.toLowerCase()));
  // "Chicken Thighs" is chicken, but "Chicken Stock" and "Sweet Potatoes" are not what the user has.
  const derived = (n: string) => DERIVED.test(n) && !DERIVED.test(want);
  const partial = all
    .filter(
      (n) =>
        !exact.includes(n) &&
        !derived(n) &&
        n.toLowerCase().split(/[\s-]+/).some((w) => forms.has(w)),
    )
    .sort((a, b) => a.length - b.length);
  return [...exact, ...partial].slice(0, max);
}

export async function getDesiRecipes(limit = 40): Promise<RecipeSummary[]> {
  "use cache";
  cacheLife("days");
  const lists = await Promise.all(DESI_AREAS.map((a) => byArea(a, limit)));
  return lists.flat().map(toSummary);
}

export type ExploreQuery = { q?: string; c?: string; a?: string; i?: string; desi?: boolean };

/** One entry point for the Explore page: name search, category, cuisine, ingredient or the desi collection. */
export async function explore({ q, c, a, i, desi }: ExploreQuery): Promise<RecipeSummary[]> {
  "use cache";
  cacheLife("days");
  if (desi) return getDesiRecipes();
  let recipes: Recipe[] = [];
  if (q) {
    recipes = await searchByName(q);
    if (recipes.length === 0) {
      // "potato" is not a dish name, but it is an ingredient
      const [name] = await resolveIngredient(q, 1);
      if (name) recipes = await byIngredient(name, 40);
    }
  } else if (c) recipes = await byCategory(c, 48);
  else if (a) recipes = await byArea(a, 48);
  else if (i) {
    const [name] = await resolveIngredient(i, 1);
    recipes = name ? await byIngredient(name, 40) : [];
  }
  return recipes.map(toSummary);
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("weeks");
  const res = await fetch(`${BASE}/categories.php`);
  if (!res.ok) return [];
  const data: { categories: Record<string, string>[] } = await res.json();
  return data.categories.map((c) => ({
    name: c.strCategory,
    image: c.strCategoryThumb,
    description: c.strCategoryDescription,
  }));
}

/** Small TheMealDB thumbnail variant (TheMealDB serves /small, /medium and /large). */
export function thumb(url: string | null, size: "small" | "medium" | "large" = "medium") {
  if (!url) return null;
  return url.includes("themealdb.com") ? `${url}/${size}` : url;
}
