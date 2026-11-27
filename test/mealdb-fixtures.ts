import { vi } from "vitest";

/** A raw TheMealDB meal, with ingredients given as [name, measure] pairs. */
export function rawMeal(
  id: string,
  title: string,
  opts: {
    category?: string;
    area?: string;
    instructions?: string;
    ingredients?: [string, string][];
    tags?: string;
  } = {},
) {
  const meal: Record<string, string | null> = {
    idMeal: id,
    strMeal: title,
    strCategory: opts.category ?? "Chicken",
    strArea: opts.area ?? "Unknown",
    strInstructions: opts.instructions ?? "Cook it well for 10 minutes.\r\nServe hot.",
    strMealThumb: `https://www.themealdb.com/images/media/meals/${id}.jpg`,
    strTags: opts.tags ?? null,
    strYoutube: "",
    strSource: null,
  };
  (opts.ingredients ?? [["Chicken", "500g"]]).forEach(([name, measure], i) => {
    meal[`strIngredient${i + 1}`] = name;
    meal[`strMeasure${i + 1}`] = measure;
  });
  for (let i = (opts.ingredients?.length ?? 1) + 1; i <= 20; i++) {
    meal[`strIngredient${i}`] = "";
    meal[`strMeasure${i}`] = " ";
  }
  return meal;
}

type Routes = Record<string, unknown>;

/**
 * Replaces fetch with a fake TheMealDB. Keys are the part of the URL after "/api/json/v1/1/",
 * e.g. "lookup.php?i=1". Unknown URLs answer { meals: null }, like TheMealDB does.
 */
export function fakeMealDb(routes: Routes) {
  const fetchMock = vi.fn(async (input: string | URL | Request) => {
    const url = String(input);
    const path = url.split("/api/json/v1/1/")[1] ?? url;
    const body = path in routes ? routes[path] : { meals: null };
    return new Response(JSON.stringify(body), { status: 200 });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}
