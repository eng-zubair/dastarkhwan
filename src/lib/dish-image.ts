import "server-only";
import { cacheLife } from "next/cache";
import { getCategories } from "./mealdb";
import type { RecipePhoto } from "./types";

/**
 * Finds a picture for a recipe the AI wrote, which has none of its own.
 *
 * Wikipedia's search is free and needs no key, and its articles' lead images are usually a good
 * photo of the dish. Search also returns cookware ("Handi"), restaurants ("KFC") and people, so a
 * result is used only if its short description is about food and its title shares a distinctive
 * word with the dish (not just "chicken"). When nothing fits, the category's picture is used.
 */

const API = "https://en.wikipedia.org/w/api.php";

/** Words too common to tie an article to a dish: "Fried chicken" is not "Chicken Handi". */
const GENERIC = new Set([
  "chicken", "beef", "lamb", "mutton", "goat", "fish", "prawn", "prawns", "egg", "eggs", "meat",
  "veg", "vegetable", "vegetables", "and", "with", "the", "style", "easy", "quick", "spicy",
  "homemade", "special", "desi", "pakistani", "indian", "recipe", "classic", "simple",
]);

const FOOD =
  /\b(dish|food|cuisine|bread|flatbread|curry|soup|stew|sweet|dessert|confection|sandwich|snack|kebab|cake|rice|salad|pastry|dumpling|noodle|pasta|pizza|burger|drink|beverage|meal|delicacy|pudding|sauce|chutney|fried|roasted|baked|grilled|cooked)/i;
const NOT_FOOD =
  /\b(restaurant|chain|brand|company|vessel|utensil|cookware|programme|program|series|film|album|song|born|village|city|district|river|spice mix)\b/i;

export type WikiPage = {
  index: number;
  title: string;
  description?: string;
  pageimage?: string;
  thumbnail?: { source: string };
};

function words(text: string) {
  return (text.toLowerCase().match(/[a-z]+/g) ?? []).filter((w) => w.length > 2 && !GENERIC.has(w));
}

/**
 * Picks the search result that best shows the dish. A shared word scores 1, and the dish's last
 * word, usually what it is ("roll", "fries"), scores 2. Ties go to Wikipedia's ranking.
 */
export function pickPage(dish: string, pages: WikiPage[]): WikiPage | null {
  const wanted = words(dish);
  const head = wanted.at(-1);
  let best: WikiPage | null = null;
  let bestScore = 0;
  for (const page of [...pages].sort((a, b) => a.index - b.index)) {
    const description = page.description ?? "";
    if (!page.thumbnail || !page.pageimage) continue;
    if (!FOOD.test(description) || NOT_FOOD.test(description)) continue;
    const have = new Set(words(page.title));
    const score = wanted.reduce((sum, w) => sum + (have.has(w) ? (w === head ? 2 : 1) : 0), 0);
    if (score > bestScore) {
      best = page;
      bestScore = score;
    }
  }
  return best;
}

async function searchWikipedia(dish: string): Promise<WikiPage[]> {
  "use cache";
  cacheLife("weeks");
  const url = new URL(API);
  url.search = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    generator: "search",
    gsrsearch: dish,
    gsrlimit: "8",
    prop: "pageimages|description",
    piprop: "thumbnail|name",
    pithumbsize: "1200",
  }).toString();
  // Wikimedia asks API clients to identify themselves.
  const res = await fetch(url, {
    headers: { "User-Agent": "Dastarkhwan/1.0 (https://dastarkhwan-ai.vercel.app)" },
    signal: AbortSignal.timeout(4000),
  });
  // Throwing (rather than returning []) keeps a failed search out of the cache.
  if (!res.ok) throw new Error(`Wikipedia search failed: ${res.status}`);
  const data: { query?: { pages?: WikiPage[] } } = await res.json();
  return data.query?.pages ?? [];
}

const wikiUrl = (title: string) =>
  `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, "_")).replace(/%3A/g, ":")}`;

export async function findDishPhoto(
  title: string,
  category: string | null,
): Promise<{ image: string; photo: RecipePhoto } | null> {
  try {
    const page = pickPage(title, await searchWikipedia(title));
    if (page?.thumbnail && page.pageimage) {
      return {
        image: page.thumbnail.source.split("?")[0],
        photo: {
          source: "wikipedia",
          article: page.title,
          articleUrl: wikiUrl(page.title),
          fileUrl: wikiUrl(`File:${page.pageimage}`),
        },
      };
    }
  } catch (err) {
    console.warn("Dish photo search failed, using the category picture:", err);
  }

  try {
    const match = category && (await getCategories()).find((c) => c.name.toLowerCase() === category.toLowerCase());
    if (match) return { image: match.image, photo: { source: "category", label: match.name } };
  } catch (err) {
    console.warn("Category picture lookup failed:", err);
  }
  return null;
}
