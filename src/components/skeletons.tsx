export function CardSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl border border-line bg-surface" aria-hidden>
      <div className="aspect-[4/3] animate-pulse bg-surface-2" />
      <div className="space-y-2 p-4">
        <div className="h-4 w-3/4 animate-pulse rounded bg-surface-2" />
        <div className="h-3 w-1/3 animate-pulse rounded bg-surface-2" />
      </div>
    </div>
  );
}

export function GridSkeleton({ count = 8, layout = "grid" }: { count?: number; layout?: "grid" | "row" }) {
  return (
    <div
      role="status"
      aria-label="Loading recipes"
      className={
        layout === "row"
          ? "flex gap-4 overflow-hidden [&>*]:w-64 [&>*]:shrink-0"
          : "grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      }
    >
      {Array.from({ length: count }, (_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}

export function RecipeSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-12 sm:px-6" role="status" aria-label="Loading recipe">
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="aspect-[4/3] animate-pulse rounded-[2rem] bg-surface-2" />
        <div className="space-y-4 self-center">
          <div className="h-5 w-40 animate-pulse rounded-full bg-surface-2" />
          <div className="h-12 w-full animate-pulse rounded-xl bg-surface-2" />
          <div className="h-12 w-2/3 animate-pulse rounded-xl bg-surface-2" />
          <div className="h-11 w-56 animate-pulse rounded-full bg-surface-2" />
        </div>
      </div>
    </div>
  );
}
