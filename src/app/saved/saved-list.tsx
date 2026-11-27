"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { RecipeGrid } from "@/components/recipe-grid";
import { GridSkeleton } from "@/components/skeletons";
import { savedStore, useHydrated } from "@/lib/store";

export function SavedList() {
  const hydrated = useHydrated();
  const saved = savedStore.use();

  if (!hydrated) return <GridSkeleton count={4} />;
  if (saved.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-line px-6 py-16 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-brand-soft text-brand">
          <Heart className="size-6" />
        </span>
        <p className="mt-4 font-display text-2xl">Nothing saved yet</p>
        <p className="mt-1 text-muted">Tap the heart on any recipe to keep it here.</p>
        <Link href="/search" className="mt-6 inline-block rounded-full bg-brand-fill px-6 py-3 font-semibold text-on-brand">
          Find something tasty
        </Link>
      </div>
    );
  }
  return <RecipeGrid recipes={saved} empty="Your saved recipes are hidden by the Halal filter." />;
}
