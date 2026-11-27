"use client";

export default function ErrorPage({ retry }: { error: Error; retry: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-28 text-center">
      <h1 className="font-display text-3xl font-semibold">Something burnt in the kitchen</h1>
      <p className="mt-2 text-muted">The recipe service may be busy. Please try again.</p>
      <button type="button" onClick={() => retry()} className="mt-8 rounded-full bg-brand-fill px-6 py-3 font-semibold text-on-brand">
        Try again
      </button>
    </div>
  );
}
