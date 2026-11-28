import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChefHat, Mic, ShieldCheck, Timer } from "lucide-react";
import { ChefPanel } from "@/components/chef-panel";
import { RecipeGrid } from "@/components/recipe-grid";
import { GridSkeleton } from "@/components/skeletons";
import { FEATURED_AREAS, getCategories, getDesiRecipes } from "@/lib/mealdb";

export default function Home() {
  return (
    <>
      <section className="hero-glow relative overflow-hidden">
        <div className="mx-auto max-w-6xl px-4 pb-16 pt-14 text-center sm:px-6 sm:pt-20">
          <p className="inline-flex animate-rise items-center gap-2 rounded-full border border-line bg-surface/70 px-3 py-1 text-xs font-semibold text-muted backdrop-blur">
            <span data-testid="live-dot" aria-hidden className="size-1.5 animate-glow rounded-full bg-leaf" /> AI chef · English, Urdu &amp; Roman Urdu
          </p>
          <h1
            className="mx-auto mt-6 max-w-3xl animate-rise font-display text-5xl font-semibold leading-[1.02] tracking-tight text-balance sm:text-7xl"
            style={{ animationDelay: "60ms" }}
          >
            Aaj kya <span className="italic text-brand">pakayein?</span>
          </h1>
          <p
            className="mt-3 animate-rise font-display text-xl italic text-muted sm:text-2xl"
            style={{ animationDelay: "90ms" }}
          >
            What should we cook today?
          </p>
          <p
            className="mx-auto mt-5 max-w-xl animate-rise text-lg text-muted text-pretty"
            style={{ animationDelay: "120ms" }}
          >
            Tell the chef what&apos;s in your kitchen or what you&apos;re craving. Get real recipes, step-by-step
            cooking mode and timers.
          </p>
          <div className="mt-10 animate-rise" style={{ animationDelay: "180ms" }}>
            <ChefPanel />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { icon: ChefHat, title: "Cooking mode", text: "One step at a time, big text, screen stays awake." },
            { icon: Timer, title: "Smart timers", text: "Times in every step become one-tap timers." },
            { icon: ShieldCheck, title: "Halal filter", text: "Pork & alcohol recipes hidden by default." },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex gap-4 rounded-3xl border border-line bg-surface p-5">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand">
                <Icon className="size-5" />
              </span>
              <div>
                <h2 className="font-semibold">{title}</h2>
                <p className="mt-0.5 text-sm text-muted">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-20 max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="دیسی ذائقے"
          title="Desi Dastarkhwan"
          text="Handi, dal, biryani and friends from South Asia & Afghanistan."
          href="/search?desi=1"
        />
        <Suspense fallback={<GridSkeleton count={4} layout="row" />}>
          <DesiRow />
        </Suspense>
      </section>

      <section className="mx-auto mt-20 max-w-6xl px-4 sm:px-6">
        <SectionHeading title="Browse by category" text="From quick breakfasts to slow-cooked lamb." href="/search" />
        <Suspense fallback={<div className="h-48 animate-pulse rounded-3xl bg-surface-2" />}>
          <Categories />
        </Suspense>
      </section>

      <section className="mx-auto mt-20 max-w-6xl px-4 sm:px-6">
        <SectionHeading title="Travel by taste" text="Pick a cuisine and explore." />
        <div className="flex flex-wrap gap-2">
          {FEATURED_AREAS.map((area) => (
            <Link
              key={area}
              href={`/search?a=${encodeURIComponent(area)}`}
              className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium transition-all hover:-translate-y-0.5 hover:border-brand/50 hover:text-brand-strong"
            >
              {area}
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-20 max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col items-start gap-4 rounded-4xl bg-ink p-8 text-bg sm:flex-row sm:items-center sm:justify-between sm:p-10">
          <div>
            <h2 className="font-display text-3xl font-semibold">Cooking with your hands full?</h2>
            <p className="mt-2 max-w-lg text-bg/70">
              Open any recipe, tap <strong>Start cooking mode</strong> and turn on the voice. Dastarkhwan reads every
              step aloud while you cook.
            </p>
          </div>
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-brand-fill text-on-brand">
            <Mic className="size-6" />
          </span>
        </div>
      </section>
    </>
  );
}

function SectionHeading({ eyebrow, title, text, href }: { eyebrow?: string; title: string; text: string; href?: string }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        {/* The Urdu subtitle sits on the heading's line, right after it, sharing its baseline. */}
        <div className="flex flex-wrap items-baseline gap-x-3">
          <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h2>
          {eyebrow && (
            <p className="font-urdu text-base text-brand sm:text-lg" lang="ur" dir="rtl">
              {eyebrow}
            </p>
          )}
        </div>
        <p className="mt-1 text-muted">{text}</p>
      </div>
      {href && (
        <Link href={href} className="flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-strong hover:underline">
          See all <ArrowRight className="size-4" />
        </Link>
      )}
    </div>
  );
}

async function DesiRow() {
  const recipes = await getDesiRecipes();
  return <RecipeGrid layout="row" recipes={recipes.slice(0, 14)} empty="Desi recipes are taking a break. Try again soon." />;
}

async function Categories() {
  const categories = await getCategories();
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
      {categories
        .filter((c) => c.name !== "Pork")
        .map((c) => (
          <Link
            key={c.name}
            href={`/search?c=${encodeURIComponent(c.name)}`}
            className="group flex flex-col items-center rounded-3xl border border-line bg-surface p-4 text-center transition-all hover:-translate-y-1 hover:border-brand/40"
          >
            <Image
              src={c.image}
              alt=""
              width={120}
              height={75}
              className="h-16 w-auto object-contain transition-transform duration-300 group-hover:scale-110"
            />
            <span className="mt-2 text-sm font-semibold">{c.name}</span>
          </Link>
        ))}
    </div>
  );
}
