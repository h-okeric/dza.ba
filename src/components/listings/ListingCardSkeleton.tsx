export function ListingCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex h-full flex-col overflow-hidden rounded-[6px] border border-border bg-card"
    >
      {/* Visual header placeholder */}
      <div className="aspect-[4/3] w-full animate-pulse border-b border-border bg-secondary" />

      {/* Body placeholders */}
      <div className="flex flex-1 flex-col gap-3 p-4">
        {/* Badges row */}
        <div className="flex items-center gap-2">
          <div className="h-5 w-16 animate-pulse rounded-[4px] bg-secondary" />
          <div className="h-5 w-16 animate-pulse rounded-[4px] bg-secondary" />
        </div>

        {/* Title */}
        <div className="space-y-2">
          <div className="h-5 w-5/6 animate-pulse rounded-[4px] bg-secondary" />
          <div className="h-5 w-2/3 animate-pulse rounded-[4px] bg-secondary" />
        </div>

        {/* Hairline footer */}
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3">
          <div className="h-3.5 w-1/2 animate-pulse rounded-[4px] bg-secondary" />
          <div className="h-3.5 w-20 animate-pulse rounded-[4px] bg-secondary" />
        </div>
      </div>
    </div>
  );
}
