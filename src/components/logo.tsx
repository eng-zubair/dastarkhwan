import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="group flex items-center gap-2.5" aria-label="Dastarkhwan home">
      <span className="grid size-9 place-items-center rounded-xl bg-brand-fill text-on-brand shadow-[0_6px_20px_-6px_var(--brand)] transition-transform group-hover:-rotate-6">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M3 13h18a9 9 0 0 1-18 0Z" />
          <path d="M12 4v3M8 5.5l1 2M16 5.5l-1 2" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-display text-xl font-semibold tracking-tight">Dastarkhwan</span>
        <span className="font-urdu text-[11px] leading-[1.6] text-muted" lang="ur" dir="rtl">
          دسترخوان
        </span>
      </span>
    </Link>
  );
}
