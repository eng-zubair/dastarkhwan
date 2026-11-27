"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart, Sparkles } from "lucide-react";
import type { RecipeSummary } from "@/lib/types";
import { savedStore, toggleSaved } from "@/lib/store";

export function recipeHref(r: Pick<RecipeSummary, "id" | "aiGenerated">) {
  return r.aiGenerated ? `/recipe/ai/${r.id}` : `/recipe/${r.id}`;
}

function thumb(url: string | null) {
  // Only meal photos have /medium variants; category pictures (used by AI recipes) do not.
  return url && url.includes("themealdb.com/images/media/meals/") ? `${url}/medium` : url;
}

export function RecipeCard({ recipe, index = 0 }: { recipe: RecipeSummary; index?: number }) {
  const saved = savedStore.use().some((r) => r.id === recipe.id);
  const image = thumb(recipe.image);

  return (
    <article
      className="group relative animate-rise overflow-hidden rounded-3xl border border-line bg-surface transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_-20px_rgba(60,30,10,0.35)]"
      style={{ animationDelay: `${Math.min(index, 12) * 40}ms` }}
    >
      <Link href={recipeHref(recipe)} className="block">
        <div className="relative aspect-4/3 overflow-hidden bg-surface-2">
          {image ? (
            <Image
              src={image}
              alt=""
              fill
              sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="grid h-full place-items-center bg-linear-to-br from-brand-soft to-leaf-soft">
              <Sparkles className="size-10 text-brand" />
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-black/45 to-transparent" />
          <div className="absolute bottom-3 left-3 flex flex-wrap gap-1.5">
            {recipe.aiGenerated && (
              <span className="flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-brand-strong backdrop-blur">
                <Sparkles className="size-3" /> AI recipe
              </span>
            )}
            {recipe.area && (
              <span className="rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-neutral-800 backdrop-blur">
                {recipe.area}
              </span>
            )}
            {!recipe.halal && (
              <span className="rounded-full bg-red-600/90 px-2 py-0.5 text-[11px] font-semibold text-white">
                Not halal
              </span>
            )}
          </div>
        </div>
        <div className="p-4 pr-14">
          <h3 className="line-clamp-2 font-display text-lg font-semibold leading-snug">{recipe.title}</h3>
          {recipe.category && <p className="mt-1 text-sm text-muted">{recipe.category}</p>}
        </div>
      </Link>
      <button
        type="button"
        onClick={() => toggleSaved(recipe)}
        aria-pressed={saved}
        aria-label={saved ? `Remove ${recipe.title} from saved` : `Save ${recipe.title}`}
        className={`absolute bottom-4 right-4 grid size-10 place-items-center rounded-full border transition-all active:scale-90 ${
          saved
            ? "border-brand bg-brand-fill text-on-brand"
            : "border-line bg-surface text-muted hover:border-brand hover:text-brand"
        }`}
      >
        <Heart className={`size-4 ${saved ? "fill-current" : ""}`} />
      </button>
    </article>
  );
}
