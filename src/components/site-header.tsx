"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, Compass, Moon, Sun } from "lucide-react";
import { Logo } from "./logo";
import { HalalToggle } from "./halal-toggle";
import { savedStore, useHydrated } from "@/lib/store";

function toggleTheme() {
  const dark = document.documentElement.classList.toggle("dark");
  localStorage.setItem("dk:theme", JSON.stringify(dark ? "dark" : "light"));
}

function NavLinks({ pathname }: { pathname: string | null }) {
  const saved = savedStore.use();
  const hydrated = useHydrated();

  const link = (href: string, label: string, icon: React.ReactNode, badge?: number) => {
    const active = pathname !== null && pathname.startsWith(href);
    return (
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={`relative flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium transition-colors ${
          active ? "bg-surface-2 text-ink" : "text-muted hover:bg-surface-2 hover:text-ink"
        }`}
      >
        {icon}
        {/* On phones only the icon shows, but screen readers still need the name. */}
        <span className="sr-only sm:not-sr-only">{label}</span>
        {hydrated && badge ? (
          <span className="grid min-w-5 place-items-center rounded-full bg-brand-fill px-1 text-[11px] font-bold leading-5 text-on-brand">
            {badge}
          </span>
        ) : null}
      </Link>
    );
  };

  return (
    <>
      {link("/search", "Explore", <Compass className="size-4" />)}
      {link("/saved", "Saved", <Bookmark className="size-4" />, saved.length)}
    </>
  );
}

function ActiveNavLinks() {
  return <NavLinks pathname={usePathname()} />;
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-bg/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-1" aria-label="Main">
          <Suspense fallback={<NavLinks pathname={null} />}>
            <ActiveNavLinks />
          </Suspense>
          <HalalToggle compact />
          <button
            type="button"
            onClick={toggleTheme}
            className="grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink"
            aria-label="Toggle dark mode"
          >
            <Sun className="hidden size-4 dark:block" />
            <Moon className="size-4 dark:hidden" />
          </button>
        </nav>
      </div>
    </header>
  );
}
