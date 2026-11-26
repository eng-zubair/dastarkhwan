"use client";

import type { RecipeSummary } from "@/lib/types";
import { halalStore } from "@/lib/store";
import { RecipeCard } from "./recipe-card";

export function RecipeGrid({
  recipes,
  empty = "No recipes found.",
  layout = "grid",
}: {
  recipes: RecipeSummary[];
  empty?: string;
  layout?: "grid" | "row";
}) {
  const halalOnly = halalStore.use();
  const visible = halalOnly ? recipes.filter((r) => r.halal) : recipes;
  const hidden = recipes.length - visible.length;

  if (visible.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-line px-6 py-12 text-center text-muted">
        <p>{empty}</p>
        {hidden > 0 && (
          <p className="mt-2 text-sm">
            {hidden} non-halal {hidden === 1 ? "recipe is" : "recipes are"} hidden. Turn off the Halal filter
            to see {hidden === 1 ? "it" : "them"}.
          </p>
        )}
      </div>
    );
  }

  return (
    <div>
      <div
        className={
          layout === "row"
            ? "scrollbar-none -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 [&>*]:w-64 [&>*]:shrink-0 [&>*]:snap-start"
            : "grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        }
      >
        {visible.map((r, i) => (
          <RecipeCard key={r.id} recipe={r} index={i} />
        ))}
      </div>
      {hidden > 0 && (
        <p className="mt-4 text-xs text-muted">
          {hidden} non-halal {hidden === 1 ? "recipe" : "recipes"} hidden by the Halal filter.
        </p>
      )}
    </div>
  );
}
