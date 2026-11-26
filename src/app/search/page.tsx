import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { RecipeGrid } from "@/components/recipe-grid";
import { SearchBox } from "@/components/search-box";
import { GridSkeleton } from "@/components/skeletons";
import { explore, FEATURED_AREAS, type ExploreQuery } from "@/lib/mealdb";

export const metadata: Metadata = {
  title: "Explore recipes",
  description: "Search recipes by dish, ingredient, category or cuisine.",
};

const CATEGORIES = ["Chicken", "Beef", "Lamb", "Goat", "Seafood", "Vegetarian", "Vegan", "Pasta", "Breakfast", "Dessert", "Starter", "Side"];

type Params = Record<string, string | string[] | undefined>;

function read(params: Params): ExploreQuery {
  const one = (k: string) => {
    const v = params[k];
    const s = Array.isArray(v) ? v[0] : v;
    return s?.trim().slice(0, 80) || undefined;
  };
  return { q: one("q"), c: one("c"), a: one("a"), i: one("i"), desi: one("desi") === "1" };
}

function describe(query: ExploreQuery) {
  if (query.desi) return { title: "Desi Dastarkhwan", text: "South Asian & Afghan home cooking." };
  if (query.q) return { title: `“${query.q}”`, text: "Search results" };
  if (query.c) return { title: query.c, text: "Category" };
  if (query.a) return { title: query.a, text: "Cuisine" };
  if (query.i) return { title: `With ${query.i}`, text: "Ingredient" };
  return null;
}

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
      <Suspense fallback={<ExploreShell query={{}} />}>
        {searchParams.then((p) => (
          <ExploreShell query={read(p)} />
        ))}
      </Suspense>
    </div>
  );
}

function ExploreShell({ query }: { query: ExploreQuery }) {
  const heading = describe(query);
  const active = (key: "c" | "a", value: string) => query[key] === value;
  const chip = (on: boolean) =>
    `shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
      on ? "border-ink bg-ink text-bg" : "border-line bg-surface hover:border-brand/50"
    }`;

  return (
    <>
      <div className="max-w-2xl">
        <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Explore</h1>
        <p className="mt-2 text-muted">
          Search by dish or ingredient, or pick a category or cuisine. Not sure what you want?{" "}
          <Link href="/" className="font-semibold text-brand-strong hover:underline">
            Ask the AI chef
          </Link>
          .
        </p>
        <div className="mt-6">
          <SearchBox key={query.q ?? ""} initial={query.q ?? ""} />
        </div>
      </div>

      <div className="mt-6 space-y-3">
        <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6">
          <Link href="/search?desi=1" className={chip(!!query.desi)}>
            🍛 Desi
          </Link>
          {CATEGORIES.map((c) => (
            <Link key={c} href={`/search?c=${encodeURIComponent(c)}`} className={chip(active("c", c))}>
              {c}
            </Link>
          ))}
        </div>
        <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6">
          {FEATURED_AREAS.map((a) => (
            <Link key={a} href={`/search?a=${encodeURIComponent(a)}`} className={chip(active("a", a))}>
              {a}
            </Link>
          ))}
        </div>
      </div>

      <section className="mt-10">
        {heading ? (
          <>
            <p className="text-sm font-medium text-muted">{heading.text}</p>
            <h2 className="font-display text-3xl font-semibold">{heading.title}</h2>
            <div className="mt-6">
              <Suspense key={JSON.stringify(query)} fallback={<GridSkeleton />}>
                <Results query={query} />
              </Suspense>
            </div>
          </>
        ) : (
          <div className="rounded-3xl border border-dashed border-line px-6 py-16 text-center">
            <p className="font-display text-2xl">What are you in the mood for?</p>
            <p className="mt-2 text-muted">Pick a chip above or search for a dish.</p>
          </div>
        )}
      </section>
    </>
  );
}

async function Results({ query }: { query: ExploreQuery }) {
  let recipes;
  try {
    recipes = await explore(query);
  } catch {
    return (
      <p className="rounded-3xl border border-red-300/50 bg-red-50 px-6 py-10 text-center text-red-700 dark:bg-red-950/40 dark:text-red-300">
        The recipe service didn&apos;t answer. Please try again in a moment.
      </p>
    );
  }
  return (
    <RecipeGrid
      recipes={recipes}
      empty={
        query.q
          ? `No recipes for “${query.q}”. Try another dish, or ask the AI chef, who can write one for you.`
          : "No recipes here yet."
      }
    />
  );
}
