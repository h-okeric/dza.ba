export function ListingCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xs"
    >
      {/* Visual header placeholder */}
      <div className="aspect-[16/10] w-full animate-pulse bg-muted" />

      {/* Body placeholders */}
      <div className="flex flex-1 flex-col gap-3 p-4">
        {/* Badges row */}
        <div className="flex items-center gap-2">
          <div className="h-5 w-16 animate-pulse rounded-full bg-muted" />
          <div className="h-5 w-16 animate-pulse rounded-full bg-muted" />
        </div>

        {/* Title + snippet */}
        <div className="space-y-2">
          <div className="h-4 w-5/6 animate-pulse rounded bg-muted" />
          <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
          <div className="h-3.5 w-full animate-pulse rounded bg-muted/80" />
          <div className="h-3.5 w-4/5 animate-pulse rounded bg-muted/80" />
        </div>

        {/* Category line */}
        <div className="mt-auto pt-1">
          <div className="h-3.5 w-1/2 animate-pulse rounded bg-muted/80" />
        </div>

        {/* Meta footer */}
        <div className="space-y-2 border-t border-border/80 pt-3">
          <div className="flex items-center justify-between gap-2">
            <div className="h-3.5 w-1/2 animate-pulse rounded bg-muted" />
            <div className="h-3.5 w-14 animate-pulse rounded bg-muted" />
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="h-3.5 w-1/3 animate-pulse rounded bg-muted" />
            <div className="h-3.5 w-20 animate-pulse rounded bg-muted" />
          </div>
        </div>
      </div>
    </div>
  );
}
