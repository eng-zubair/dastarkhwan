"use client";

import { useSyncExternalStore } from "react";
import type { Recipe, RecipeSummary } from "./types";

/** A tiny localStorage-backed store that stays in sync across components and tabs. */
function createLocalStore<T>(key: string, fallback: T) {
  const listeners = new Set<() => void>();
  let cachedRaw: string | null | undefined;
  let cachedValue: T = fallback;

  const read = (): T => {
    const raw = localStorage.getItem(key);
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      try {
        cachedValue = raw === null ? fallback : (JSON.parse(raw) as T);
      } catch {
        cachedValue = fallback;
      }
    }
    return cachedValue;
  };

  const subscribe = (cb: () => void) => {
    listeners.add(cb);
    const onStorage = (e: StorageEvent) => e.key === key && cb();
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(cb);
      window.removeEventListener("storage", onStorage);
    };
  };

  const set = (next: T | ((prev: T) => T)) => {
    const value = typeof next === "function" ? (next as (p: T) => T)(read()) : next;
    localStorage.setItem(key, JSON.stringify(value));
    listeners.forEach((l) => l());
  };

  const use = () => useSyncExternalStore(subscribe, read, () => fallback);

  return { use, set, read };
}

export const savedStore = createLocalStore<RecipeSummary[]>("dk:saved", []);
export const halalStore = createLocalStore<boolean>("dk:halal", true);
export const aiRecipeStore = createLocalStore<Record<string, Recipe>>("dk:ai-recipes", {});

export function toggleSaved(recipe: RecipeSummary) {
  savedStore.set((list) =>
    list.some((r) => r.id === recipe.id)
      ? list.filter((r) => r.id !== recipe.id)
      : [recipe, ...list],
  );
}

export function rememberAiRecipe(recipe: Recipe) {
  aiRecipeStore.set((all) => {
    const entries = Object.entries({ ...all, [recipe.id]: recipe });
    // keep the 30 most recent so localStorage stays small
    return Object.fromEntries(entries.slice(-30));
  });
}

/** True once the component runs in the browser (false during server render). */
export function useHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}
