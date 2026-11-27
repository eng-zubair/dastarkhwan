import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-28 text-center">
      <p aria-hidden className="font-display text-8xl font-semibold text-brand/30">404</p>
      <h1 className="mt-2 font-display text-3xl font-semibold">This plate is empty</h1>
      <p className="mt-2 text-muted">We couldn&apos;t find that page or recipe.</p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/" className="rounded-full bg-brand-fill px-6 py-3 font-semibold text-on-brand">
          Ask the AI chef
        </Link>
        <Link href="/search" className="rounded-full border border-line px-6 py-3 font-semibold">
          Explore
        </Link>
      </div>
    </div>
  );
}
