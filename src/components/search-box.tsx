"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search } from "lucide-react";

export function SearchBox({ initial = "" }: { initial?: string }) {
  const router = useRouter();
  const [q, setQ] = useState(initial);
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const query = q.trim();
        router.push(query ? `/search?q=${encodeURIComponent(query)}` : "/search");
      }}
      className="flex items-center gap-2 rounded-full border border-line bg-surface p-1.5 pl-4 transition-colors focus-within:border-brand/60"
    >
      <Search className="size-4 shrink-0 text-muted" aria-hidden />
      <label htmlFor="search" className="sr-only">
        Search recipes
      </label>
      <input
        id="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search a dish, e.g. biryani, kebab, lasagne"
        className="min-w-0 flex-1 bg-transparent py-1.5 outline-none placeholder:text-muted/80"
      />
      <button type="submit" className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-bg transition-opacity hover:opacity-85">
        Search
      </button>
    </form>
  );
}
