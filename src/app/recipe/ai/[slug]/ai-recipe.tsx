"use client";

import Link from "next/link";
import { Sparkles } from "lucide-react";
import { RecipeView } from "@/components/recipe-view";
import { RecipeSkeleton } from "@/components/skeletons";
import { aiRecipeStore, useHydrated } from "@/lib/store";

/** AI recipes live only in this browser (localStorage), so they are read on the client. */
export function AiRecipe({ slug }: { slug: string }) {
  const hydrated = useHydrated();
  const recipes = aiRecipeStore.use();
  const recipe = recipes[decodeURIComponent(slug)];

  if (!hydrated) return <RecipeSkeleton />;
  if (!recipe) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <Sparkles className="mx-auto size-10 text-brand" />
        <h1 className="mt-4 font-display text-3xl font-semibold">This AI recipe isn&apos;t on this device</h1>
        <p className="mt-2 text-muted">
          Recipes the AI chef writes are kept in the browser that asked for them. Ask the chef again and it will
          write a fresh one.
        </p>
        <Link href="/" className="mt-6 inline-block rounded-full bg-brand-fill px-6 py-3 font-semibold text-on-brand">
          Ask the AI chef
        </Link>
      </div>
    );
  }
  return <RecipeView recipe={recipe} />;
}
