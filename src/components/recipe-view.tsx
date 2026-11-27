"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  ChefHat,
  Clock,
  ClipboardList,
  ExternalLink,
  Heart,
  ListOrdered,
  Minus,
  Plus,
  Share2,
  Sparkles,
  Timer,
  TriangleAlert,
  Users,
} from "lucide-react";
import type { Recipe } from "@/lib/types";
import { toSummary } from "@/lib/types";
import { scaleMeasure } from "@/lib/measure";
import { findDuration, formatDuration } from "@/lib/timer";
import { savedStore, toggleSaved } from "@/lib/store";
import { CookingMode } from "./cooking-mode";
import { TimerPill, startTimer, toggleTimer, useCountdown, type TimerState } from "./kitchen-timer";

const FACTORS = [0.5, 1, 2, 3];

function youtubeId(url: string | null) {
  if (!url) return null;
  return url.match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/)?.[1] ?? null;
}

/**
 * A designed cover for a recipe with no photo, like a cookbook's title page. Hidden from screen
 * readers, since the page heading next to it says the same.
 */
function RecipeCover({ recipe }: { recipe: Recipe }) {
  const meta = [recipe.area, recipe.category].filter(Boolean).join(" · ");
  return (
    <div
      data-testid="recipe-cover"
      aria-hidden
      className="relative flex h-full flex-col justify-between overflow-hidden bg-linear-to-br from-brand-soft via-surface-2 to-leaf-soft p-8 sm:p-10"
    >
      <ChefHat className="absolute -bottom-10 -right-10 size-72 -rotate-12 text-brand opacity-10" strokeWidth={1.25} />
      <div className="absolute inset-4 rounded-3xl border border-brand/20" />
      <span className="relative inline-flex w-fit items-center gap-1.5 rounded-full bg-surface/70 px-3 py-1 text-xs font-semibold text-brand-strong backdrop-blur">
        <Sparkles className="size-3.5" /> Written fresh by your AI chef
      </span>
      <div className="relative">
        {meta && <p className="text-sm font-semibold uppercase tracking-[0.2em] text-brand-strong">{meta}</p>}
        <p className="mt-2 font-display text-4xl font-semibold leading-tight text-balance sm:text-5xl">{recipe.title}</p>
        {recipe.totalTime && <p className="mt-3 text-muted">Ready in {recipe.totalTime}</p>}
      </div>
    </div>
  );
}

export function RecipeView({ recipe }: { recipe: Recipe }) {
  const saved = savedStore.use().some((r) => r.id === recipe.id);
  const [factor, setFactor] = useState(1);
  const [servings, setServings] = useState(recipe.servings ?? 0);
  const [checked, setChecked] = useState<Set<number>>(new Set());
  const [cooking, setCooking] = useState(false);
  const [timer, setTimer] = useState<TimerState | null>(null);
  const [copied, setCopied] = useState<"" | "list" | "link">("");
  const left = useCountdown(timer, () => {});

  const scale = recipe.servings ? servings / recipe.servings : factor;
  const video = youtubeId(recipe.youtube);
  // An AI recipe shows a photo only if Gemini confirmed it shows the dish (see lib/dish-image.ts).
  const image = recipe.aiGenerated && recipe.photo?.source !== "wikipedia" ? null : recipe.image;

  const toggleCheck = (i: number) =>
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  const flash = (what: "list" | "link") => {
    setCopied(what);
    setTimeout(() => setCopied(""), 1800);
  };

  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: recipe.title, url });
      } catch {
        // user cancelled
      }
      return;
    }
    await navigator.clipboard.writeText(url);
    flash("link");
  }

  async function copyList() {
    const lines = recipe.ingredients
      .filter((_, i) => !checked.has(i))
      .map((ing) => `• ${scaleMeasure(ing.measure, scale)} ${ing.name}`.replace(/\s+/g, " "));
    await navigator.clipboard.writeText(`${recipe.title}: shopping list\n${lines.join("\n")}`);
    flash("list");
  }

  return (
    <article className="mx-auto max-w-6xl px-4 pb-10 pt-6 sm:px-6">
      <Link href="/search" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Explore recipes
      </Link>

      {/* Hero */}
      <header className="mt-5 grid items-center gap-8 lg:grid-cols-2">
        <div className="relative aspect-4/3 animate-pop overflow-hidden rounded-4xl bg-surface-2 shadow-[0_30px_60px_-35px_rgba(60,30,10,0.6)]">
          {image ? (
            <Image src={image} alt={recipe.title} fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          ) : (
            <RecipeCover recipe={recipe} />
          )}
          {image && recipe.photo && (
            <p className="absolute bottom-3 right-3 rounded-full bg-black/55 px-3 py-1 text-xs text-white backdrop-blur">
              Photo:{" "}
              <a href={recipe.photo.fileUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                Wikipedia
              </a>
            </p>
          )}
        </div>

        <div className="animate-rise">
          <div className="flex flex-wrap gap-2">
            {recipe.aiGenerated && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-strong">
                <Sparkles className="size-3.5" /> AI recipe
              </span>
            )}
            {recipe.area && (
              <Link href={`/search?a=${encodeURIComponent(recipe.area)}`} className="rounded-full bg-surface-2 px-3 py-1 text-xs font-semibold hover:bg-line">
                {recipe.area}
              </Link>
            )}
            {recipe.category && (
              <Link href={`/search?c=${encodeURIComponent(recipe.category)}`} className="rounded-full bg-surface-2 px-3 py-1 text-xs font-semibold hover:bg-line">
                {recipe.category}
              </Link>
            )}
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${recipe.halal ? "bg-leaf-soft text-leaf" : "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"}`}
            >
              {recipe.halal ? "Halal-friendly" : "Contains non-halal ingredients"}
            </span>
          </div>

          <h1 className="mt-4 font-display text-4xl font-semibold leading-[1.05] tracking-tight text-balance sm:text-5xl">
            {recipe.title}
          </h1>
          {recipe.description && <p className="mt-4 text-lg text-muted">{recipe.description}</p>}

          <dl className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-sm">
            {recipe.totalTime && (
              <div className="flex items-center gap-2">
                <Clock className="size-4 text-brand" />
                <dt className="sr-only">Time</dt>
                <dd className="font-semibold">{recipe.totalTime}</dd>
              </div>
            )}
            <div className="flex items-center gap-2">
              <ClipboardList className="size-4 text-brand" />
              <dt className="sr-only">Ingredients</dt>
              <dd className="font-semibold">
                {recipe.ingredients.length} {recipe.ingredients.length === 1 ? "ingredient" : "ingredients"}
              </dd>
            </div>
            <div className="flex items-center gap-2">
              <ListOrdered className="size-4 text-brand" />
              <dt className="sr-only">Steps</dt>
              <dd className="font-semibold">
                {recipe.steps.length} {recipe.steps.length === 1 ? "step" : "steps"}
              </dd>
            </div>
          </dl>

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setCooking(true)}
              disabled={recipe.steps.length === 0}
              className="inline-flex items-center gap-2 rounded-full bg-brand-fill px-6 py-3 font-semibold text-on-brand shadow-[0_10px_30px_-10px_var(--brand)] transition-all hover:bg-brand-strong active:scale-95 disabled:opacity-40"
            >
              <ChefHat className="size-5" /> Start cooking mode
            </button>
            <button
              type="button"
              onClick={() => toggleSaved(toSummary(recipe))}
              aria-pressed={saved}
              className={`inline-flex items-center gap-2 rounded-full border px-5 py-3 font-semibold transition-colors ${
                saved ? "border-brand bg-brand-soft text-brand-strong" : "border-line bg-surface hover:border-brand/60"
              }`}
            >
              <Heart className={`size-4 ${saved ? "fill-current" : ""}`} /> {saved ? "Saved" : "Save"}
            </button>
            <button
              type="button"
              onClick={share}
              className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-5 py-3 font-semibold transition-colors hover:border-brand/60"
            >
              <Share2 className="size-4" /> {copied === "link" ? "Link copied" : "Share"}
            </button>
          </div>
        </div>
      </header>

      {recipe.aiGenerated && (
        <p className="mt-8 flex gap-3 rounded-2xl border border-brand/25 bg-brand-soft/50 p-4 text-sm">
          <TriangleAlert className="size-5 shrink-0 text-brand-strong" />
          This recipe was written by AI. Quantities and timings are a good starting point, so taste and adjust as
          you cook.
        </p>
      )}

      {/* Body */}
      <div className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,380px)_1fr]">
        <section aria-labelledby="ingredients" className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-3xl border border-line bg-surface p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 id="ingredients" className="font-display text-2xl font-semibold">
                Ingredients
              </h2>
              {recipe.servings ? (
                <div className="flex items-center gap-1 rounded-full bg-surface-2 p-1">
                  <button
                    type="button"
                    aria-label="Fewer servings"
                    onClick={() => setServings((s) => Math.max(1, s - 1))}
                    className="grid size-7 place-items-center rounded-full hover:bg-surface"
                  >
                    <Minus className="size-3.5" />
                  </button>
                  <span className="flex min-w-16 items-center justify-center gap-1 text-sm font-semibold tabular-nums">
                    <Users className="size-3.5" /> {servings}
                  </span>
                  <button
                    type="button"
                    aria-label="More servings"
                    onClick={() => setServings((s) => Math.min(50, s + 1))}
                    className="grid size-7 place-items-center rounded-full hover:bg-surface"
                  >
                    <Plus className="size-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex rounded-full bg-surface-2 p-1" role="group" aria-label="Scale recipe">
                  {FACTORS.map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setFactor(f)}
                      aria-pressed={factor === f}
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                        factor === f ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"
                      }`}
                    >
                      {f === 0.5 ? "½" : f}×
                    </button>
                  ))}
                </div>
              )}
            </div>

            <ul className="mt-5 divide-y divide-line">
              {recipe.ingredients.map((ing, i) => {
                const done = checked.has(i);
                return (
                  <li key={`${ing.name}-${i}`}>
                    <button
                      type="button"
                      onClick={() => toggleCheck(i)}
                      aria-pressed={done}
                      className="flex w-full items-center gap-3 py-2.5 text-left"
                    >
                      <span
                        className={`grid size-5 shrink-0 place-items-center rounded-md border transition-colors ${
                          done ? "border-leaf bg-leaf-fill text-on-leaf" : "border-line"
                        }`}
                      >
                        {done && <Check className="size-3.5" />}
                      </span>
                      <span className={`flex-1 transition-opacity ${done ? "line-through opacity-50" : ""}`}>
                        <span className="font-semibold">{scaleMeasure(ing.measure, scale)}</span>{" "}
                        <span className="text-muted">{ing.name}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <button
              type="button"
              onClick={copyList}
              className="mt-5 w-full rounded-full border border-line py-2.5 text-sm font-semibold transition-colors hover:border-brand/60"
            >
              {copied === "list" ? "Copied ✓" : "Copy shopping list"}
            </button>
            <p className="mt-2 text-center text-xs text-muted">Tick what you already have; it won&apos;t be copied.</p>
          </div>
        </section>

        <section aria-labelledby="method">
          <h2 id="method" className="font-display text-2xl font-semibold">
            Method
          </h2>
          {recipe.aiSteps && (
            <p className="mt-4 flex gap-3 rounded-2xl border border-brand/25 bg-brand-soft/50 p-4 text-sm">
              <Sparkles className="size-5 shrink-0 text-brand-strong" />
              The original recipe had almost no method, so these steps were written by AI from the ingredients. Use
              them as a guide and adjust as you cook.
            </p>
          )}
          <ol className="mt-6 space-y-6">
            {recipe.steps.map((step, i) => {
              const secs = findDuration(step);
              return (
                <li key={i} className="flex gap-4">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft font-display font-semibold text-brand-strong">
                    {i + 1}
                  </span>
                  <div className="pt-1.5">
                    <p className="leading-relaxed">{step}</p>
                    {secs && (
                      <button
                        type="button"
                        onClick={() => setTimer(startTimer(`Step ${i + 1}`, secs))}
                        className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1 text-xs font-semibold text-muted transition-colors hover:bg-brand-soft hover:text-brand-strong"
                      >
                        <Timer className="size-3.5" /> Start {formatDuration(secs)} timer
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>

          {video && (
            <div className="mt-12">
              <h2 className="font-display text-2xl font-semibold">Watch it made</h2>
              <div className="mt-4 aspect-video overflow-hidden rounded-3xl border border-line bg-surface-2">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${video}`}
                  title={`${recipe.title} video`}
                  loading="lazy"
                  allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="size-full"
                />
              </div>
            </div>
          )}

          {recipe.source && (
            <a
              href={recipe.source}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-8 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
            >
              Original source <ExternalLink className="size-3.5" />
            </a>
          )}
        </section>
      </div>

      {cooking && (
        <CookingMode
          recipe={recipe}
          scale={scale}
          onClose={() => setCooking(false)}
          onTimer={(label, secs) => setTimer(startTimer(label, secs))}
        />
      )}

      {timer && left !== null && (
        <div className="fixed bottom-5 left-1/2 z-60 -translate-x-1/2 animate-pop">
          <TimerPill
            timer={timer}
            left={left}
            onToggle={() => setTimer((t) => (t ? toggleTimer(t, left) : t))}
            onClear={() => setTimer(null)}
          />
        </div>
      )}
    </article>
  );
}
