"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ClipboardList, Lightbulb, Timer, Volume2, VolumeX, X } from "lucide-react";
import type { Recipe } from "@/lib/types";
import { scaleMeasure } from "@/lib/measure";
import { findDuration, formatDuration } from "@/lib/timer";

type Props = {
  recipe: Recipe;
  scale: number;
  onClose: () => void;
  onTimer: (label: string, seconds: number) => void;
};

/** Full-screen, one-step-at-a-time view that keeps the screen awake while you cook. */
export function CookingMode({ recipe, scale, onClose, onTimer }: Props) {
  const [step, setStep] = useState(0);
  const [showIngredients, setShowIngredients] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [awake, setAwake] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  const total = recipe.steps.length;
  const text = recipe.steps[step];
  const secs = findDuration(text);
  const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;

  const go = useCallback(
    (delta: number) => setStep((s) => Math.min(total - 1, Math.max(0, s + delta))),
    [total],
  );

  // Keep the screen on (Wake Lock API) while cooking mode is open.
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;
    const acquire = async () => {
      try {
        if ("wakeLock" in navigator && document.visibilityState === "visible") {
          lock = await navigator.wakeLock.request("screen");
          if (cancelled) lock.release();
          else setAwake(true);
        }
      } catch {
        setAwake(false);
      }
    };
    acquire();
    const onVisible = () => document.visibilityState === "visible" && acquire();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      lock?.release().catch(() => {});
    };
  }, []);

  // Lock page scroll, focus the dialog and wire keyboard shortcuts.
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        go(1);
      }
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      window.speechSynthesis?.cancel();
    };
  }, [go, onClose]);

  // Read the current step aloud when voice is on.
  useEffect(() => {
    if (!speaking || !canSpeak) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(`Step ${step + 1}. ${text}`);
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
  }, [speaking, step, text, canSpeak]);

  // Swipe left/right on touch screens.
  const touchX = useRef<number | null>(null);

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={`Cooking mode: ${recipe.title}`}
      className="fixed inset-0 z-50 flex animate-pop flex-col bg-bg outline-none"
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1);
        touchX.current = null;
      }}
    >
      {/* progress */}
      <div className="h-1.5 bg-surface-2">
        <div className="h-full bg-brand transition-all duration-500" style={{ width: `${((step + 1) / total) * 100}%` }} />
      </div>

      <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-8">
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-semibold">{recipe.title}</p>
          <p className="text-xs text-muted">
            Step {step + 1} of {total}
            {awake && " · Screen will stay on"}
          </p>
        </div>
        <div className="flex items-center gap-1">
          {canSpeak && (
            <button
              type="button"
              onClick={() => {
                if (speaking) window.speechSynthesis.cancel();
                setSpeaking((s) => !s);
              }}
              aria-pressed={speaking}
              aria-label={speaking ? "Stop reading aloud" : "Read steps aloud"}
              className={`grid size-10 place-items-center rounded-full transition-colors ${speaking ? "bg-brand-fill text-on-brand" : "hover:bg-surface-2"}`}
            >
              {speaking ? <Volume2 className="size-5" /> : <VolumeX className="size-5" />}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowIngredients((s) => !s)}
            aria-pressed={showIngredients}
            aria-label="Show ingredients"
            className={`grid size-10 place-items-center rounded-full transition-colors ${showIngredients ? "bg-surface-2" : "hover:bg-surface-2"}`}
          >
            <ClipboardList className="size-5" />
          </button>
          <button type="button" onClick={onClose} aria-label="Exit cooking mode" className="grid size-10 place-items-center rounded-full hover:bg-surface-2">
            <X className="size-5" />
          </button>
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1">
        <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-6 py-8 sm:px-16">
          <div key={step} className="w-full max-w-3xl animate-rise">
            <span aria-hidden className="font-display text-7xl font-semibold text-brand sm:text-8xl">{String(step + 1).padStart(2, "0")}</span>
            <p className="mt-2 text-2xl leading-snug font-medium text-balance sm:text-3xl sm:leading-snug">{text}</p>
            {secs && (
              <button
                type="button"
                onClick={() => onTimer(`Step ${step + 1}`, secs)}
                className="mt-8 inline-flex items-center gap-2 rounded-full bg-brand-soft px-5 py-3 font-semibold text-brand-strong transition-transform active:scale-95"
              >
                <Timer className="size-5" /> Start {formatDuration(secs)} timer
              </button>
            )}
            {step === total - 1 && (
              <p className="mt-8 flex items-center gap-2 text-leaf">
                <Lightbulb className="size-5" /> Last step. Mubarak ho, enjoy your meal!
              </p>
            )}
          </div>
        </div>

        {showIngredients && (
          <aside className="absolute inset-y-0 right-0 w-full max-w-sm animate-pop overflow-y-auto border-l border-line bg-surface p-6 shadow-2xl sm:static sm:shadow-none">
            <h2 className="font-display text-xl font-semibold">Ingredients</h2>
            <ul className="mt-4 space-y-2 text-sm">
              {recipe.ingredients.map((ing, i) => (
                <li key={i}>
                  <span className="font-semibold">{scaleMeasure(ing.measure, scale)}</span>{" "}
                  <span className="text-muted">{ing.name}</span>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-line px-4 py-4 sm:px-8">
        <button
          type="button"
          onClick={() => go(-1)}
          disabled={step === 0}
          className="inline-flex items-center gap-1 rounded-full border border-line px-5 py-3 font-semibold disabled:opacity-30"
        >
          <ChevronLeft className="size-5" /> Back
        </button>
        <p className="hidden text-xs text-muted sm:block">Use ← → keys or swipe</p>
        {step < total - 1 ? (
          <button
            type="button"
            onClick={() => go(1)}
            className="inline-flex items-center gap-1 rounded-full bg-brand-fill px-6 py-3 font-semibold text-on-brand active:scale-95"
          >
            Next <ChevronRight className="size-5" />
          </button>
        ) : (
          <button type="button" onClick={onClose} className="rounded-full bg-leaf-fill px-6 py-3 font-semibold text-on-leaf active:scale-95">
            Finish
          </button>
        )}
      </div>
    </div>
  );
}
