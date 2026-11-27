"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUp, ChefHat, Clock, Sparkles, Users } from "lucide-react";
import type { ChefResponse } from "@/lib/types";
import { rememberAiRecipe } from "@/lib/store";
import { RecipeGrid } from "./recipe-grid";

const SUGGESTIONS = [
  "Fridge mein chicken, aloo aur dahi hai",
  "Chicken karahi kaise banayein?",
  "A quick vegetarian dinner",
  "Kuch meetha banana hai",
  "Spicy Turkish lamb",
];

const THINKING = [
  "Aap ki baat samajh raha hoon…",
  "Recipes dhoond raha hoon…",
  "Dastarkhwan saja raha hoon…",
];

type Turn =
  | { role: "user"; text: string }
  | { role: "chef"; data: ChefResponse }
  | { role: "error"; text: string };

export function ChefPanel() {
  const [input, setInput] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState(0);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!busy) return;
    const id = setInterval(() => setPhase((p) => Math.min(p + 1, THINKING.length - 1)), 1800);
    return () => clearInterval(id);
  }, [busy]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [turns, busy]);

  async function ask(text: string) {
    const message = text.trim();
    if (message.length < 2 || busy) return;
    setInput("");
    setPhase(0);
    setBusy(true);
    setTurns((t) => [...t.slice(-6), { role: "user", text: message }]);
    try {
      const res = await fetch("/api/chef", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      if (data.aiRecipe) rememberAiRecipe(data.aiRecipe);
      setTurns((t) => [...t, { role: "chef", data }]);
    } catch (err) {
      setTurns((t) => [
        ...t,
        { role: "error", text: err instanceof Error ? err.message : "Something went wrong." },
      ]);
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl">
      {(turns.length > 0 || busy) && (
        <div className="mb-6 space-y-5 text-left" aria-live="polite">
          {turns.map((turn, i) => {
            if (turn.role === "user")
              return (
                <div key={i} className="flex animate-pop justify-end">
                  <p className="max-w-[85%] rounded-3xl rounded-br-md bg-ink px-4 py-2.5 text-bg">{turn.text}</p>
                </div>
              );
            if (turn.role === "error")
              return (
                <p key={i} className="animate-pop rounded-2xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
                  {turn.text}
                </p>
              );
            return <ChefTurn key={i} data={turn.data} />;
          })}

          {busy && (
            <div className="flex animate-pop items-center gap-3">
              <ChefAvatar />
              <div className="flex items-center gap-3 rounded-3xl rounded-tl-md bg-surface px-4 py-3 text-sm text-muted ring-1 ring-line">
                <span className="flex gap-1" aria-hidden>
                  <span className="typing-dot size-1.5 rounded-full bg-brand" />
                  <span className="typing-dot size-1.5 rounded-full bg-brand" />
                  <span className="typing-dot size-1.5 rounded-full bg-brand" />
                </span>
                {THINKING[phase]}
              </div>
            </div>
          )}
        </div>
      )}

      <div ref={endRef} className="scroll-mb-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
          className="group relative rounded-[28px] border border-line bg-surface p-2 shadow-[0_20px_60px_-30px_rgba(120,60,10,0.45)] transition-shadow focus-within:border-brand/50 focus-within:shadow-[0_20px_60px_-24px_var(--brand)]"
        >
          <label htmlFor="chef-input" className="sr-only">
            Ask the AI chef
          </label>
          <div className="flex items-end gap-2">
            <Sparkles className="mb-3.5 ml-3 size-5 shrink-0 text-brand" aria-hidden />
            <textarea
              id="chef-input"
              ref={inputRef}
              rows={1}
              value={input}
              maxLength={400}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  ask(input);
                }
              }}
              placeholder="Fridge mein kya hai? Ya koi dish ka naam likhein…"
              className="field-sizing-content max-h-40 min-h-12 flex-1 resize-none bg-transparent py-3 text-base outline-none placeholder:text-muted/80"
            />
            <button
              type="submit"
              disabled={busy || input.trim().length < 2}
              aria-label="Ask"
              className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-fill text-on-brand transition-all hover:bg-brand-strong active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowUp className="size-5" />
            </button>
          </div>
        </form>
        <p className="mt-2 text-center text-xs text-muted">
          AI-written recipes are marked. Always use your own judgement in the kitchen.
        </p>
      </div>

      {turns.length === 0 && (
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => ask(s)}
              className="rounded-full border border-line bg-surface/70 px-3.5 py-1.5 text-sm text-muted transition-colors hover:border-brand/50 hover:text-ink"
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ChefAvatar() {
  return (
    <span className="grid size-9 shrink-0 place-items-center self-start rounded-full bg-brand-soft text-brand">
      <ChefHat className="size-5" />
    </span>
  );
}

function ChefTurn({ data }: { data: ChefResponse }) {
  const ai = data.aiRecipe;
  return (
    <div className="animate-pop space-y-4">
      <div className="flex gap-3">
        <ChefAvatar />
        <div className="max-w-[90%] rounded-3xl rounded-tl-md bg-surface px-4 py-3 ring-1 ring-line">
          <p className="leading-relaxed">{data.reply}</p>
          <p className="mt-2 text-[11px] font-medium uppercase tracking-wider text-muted">
            {data.engine === "gemini" ? "✦ AI Chef" : "Smart search"}
          </p>
        </div>
      </div>

      {ai && (
        <Link
          href={`/recipe/ai/${ai.id}`}
          className="group ml-12 block overflow-hidden rounded-3xl border border-brand/30 bg-linear-to-br from-brand-soft via-surface to-leaf-soft p-5 transition-all hover:-translate-y-0.5 hover:shadow-lg"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-brand-strong">
            <Sparkles className="size-3.5" /> Written for you by AI
          </span>
          <h3 className="mt-3 font-display text-2xl font-semibold">{ai.title}</h3>
          {ai.description && <p className="mt-1 text-muted">{ai.description}</p>}
          <div className="mt-3 flex flex-wrap gap-4 text-sm text-muted">
            {ai.totalTime && (
              <span className="flex items-center gap-1.5">
                <Clock className="size-4" /> {ai.totalTime}
              </span>
            )}
            {ai.servings && (
              <span className="flex items-center gap-1.5">
                <Users className="size-4" /> {ai.servings} servings
              </span>
            )}
            <span>{ai.ingredients.length} ingredients</span>
          </div>
          <span className="mt-4 inline-block font-semibold text-brand-strong group-hover:underline">
            Open recipe →
          </span>
        </Link>
      )}

      {data.recipes.length > 0 && (
        <div className="sm:ml-12">
          <RecipeGrid
            layout="row"
            recipes={data.recipes}
            empty="All matches were hidden by the Halal filter."
          />
        </div>
      )}
    </div>
  );
}
