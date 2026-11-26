"use client";

import { halalStore } from "@/lib/store";

export function HalalToggle({ compact = false }: { compact?: boolean }) {
  const on = halalStore.use();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => halalStore.set(!on)}
      title={on ? "Showing halal recipes only" : "Showing all recipes"}
      className={`flex items-center gap-2 rounded-full border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
        on
          ? "border-leaf/30 bg-leaf-soft text-leaf"
          : "border-line bg-surface text-muted hover:text-ink"
      }`}
    >
      <span
        className={`relative h-4 w-7 rounded-full transition-colors ${on ? "bg-leaf" : "bg-line"}`}
        aria-hidden
      >
        <span
          className={`absolute top-0.5 size-3 rounded-full bg-white shadow transition-all ${on ? "left-3.5" : "left-0.5"}`}
        />
      </span>
      {compact ? "Halal" : on ? "Halal only" : "All recipes"}
    </button>
  );
}
