import { useCallback, useId, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Gift,
  HandHeart,
  Info,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router-dom';
import { ListingCard } from '@/components/listings/ListingCard';
import { ListingCardSkeleton } from '@/components/listings/ListingCardSkeleton';
import { ListingsFilterControls } from '@/components/listings/ListingsFilterControls';
import { ListingsFilterSheet } from '@/components/listings/ListingsFilterSheet';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useListingsFeed } from '@/hooks/useListingsFeed';
import { cn } from '@/lib/utils';

interface BrowseLocationState {
  onboardingSaved?: boolean;
  listingDeleted?: boolean;
}

interface ActiveFilterPill {
  key: string;
  label: string;
  tone?: 'offer' | 'need' | 'default';
  onRemove: () => void;
}

const SKELETON_COUNT = 6;

function buildPaginationPages(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | 'ellipsis'> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) {
    pages.push('ellipsis');
  }
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  if (end < total - 1) {
    pages.push('ellipsis');
  }
  pages.push(total);
  return pages;
}

export function BrowsePage() {
  const { t } = useTranslation(['listings', 'common', 'auth']);
  const location = useLocation();
  const state = (location.state as BrowseLocationState | null) ?? null;

  const {
    filters,
    searchInput,
    setSearchInput,
    updateFilters,
    setPage,
    clearAllFilters,
    items,
    totalCount,
    totalPages,
    isLoading,
    error,
    retry,
    activeFilterCount,
    hasAnyActiveCriteria,
    isSupabaseConfigured,
  } = useListingsFeed();

  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);
  const mobileSearchInputId = useId();
  const sidebarSearchInputId = useId();
  const feedTopRef = useRef<HTMLDivElement | null>(null);

  const handleCloseFilterSheet = useCallback(() => {
    setIsFilterSheetOpen(false);
  }, []);

  const handlePageChange = useCallback(
    (nextPage: number) => {
      setPage(nextPage);
      feedTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    [setPage],
  );

  const activeFilterPills = useMemo<ActiveFilterPill[]>(() => {
    const pills: ActiveFilterPill[] = [];

    if (filters.q) {
      pills.push({
        key: 'q',
        label: t('listings:browse.activePills.search', { query: filters.q }),
        onRemove: () => updateFilters({ q: '' }),
      });
    }

    if (filters.type) {
      pills.push({
        key: 'type',
        label: t(`common:listings.types.${filters.type}`),
        tone: filters.type === 'offer' ? 'offer' : 'need',
        onRemove: () => updateFilters({ type: '' }),
      });
    }

    if (filters.kind) {
      pills.push({
        key: 'kind',
        label: t(`common:listings.kinds.${filters.kind}`),
        onRemove: () => updateFilters({ kind: '' }),
      });
    }

    if (filters.category) {
      pills.push({
        key: 'category',
        label: t(`listings:categories.${filters.category}`),
        onRemove: () => updateFilters({ category: '' }),
      });
    }

    if (filters.condition && filters.kind !== 'service') {
      pills.push({
        key: 'condition',
        label: t(`listings:conditions.${filters.condition}`),
        onRemove: () => updateFilters({ condition: '' }),
      });
    }

    if (filters.region) {
      pills.push({
        key: 'region',
        label: t(`common:regions.${filters.region}`),
        onRemove: () => updateFilters({ region: '', city: '' }),
      });
    }

    if (filters.region && filters.city) {
      pills.push({
        key: 'city',
        label: filters.city,
        onRemove: () => updateFilters({ city: '' }),
      });
    }

    if (filters.remote) {
      pills.push({
        key: 'remote',
        label: t('common:listings.onlineRemote'),
        onRemove: () => updateFilters({ remote: false }),
      });
    }

    if (filters.account) {
      pills.push({
        key: 'account',
        label: t(`common:listings.accountTypes.${filters.account}`),
        onRemove: () => updateFilters({ account: '' }),
      });
    }

    if (filters.status) {
      pills.push({
        key: 'status',
        label: t(`common:listings.statuses.${filters.status}`),
        onRemove: () => updateFilters({ status: '' }),
      });
    }

    return pills;
  }, [filters, t, updateFilters]);

  const paginationPages = useMemo(
    () => buildPaginationPages(filters.page, totalPages),
    [filters.page, totalPages],
  );

  return (
    <div
      ref={feedTopRef}
      className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8"
    >
      {/* Preserved onboarding success alert */}
      {state?.onboardingSaved && (
        <Alert variant="success">
          <CheckCircle2 aria-hidden="true" />
          <AlertDescription>{t('auth:onboarding.saveSuccess')}</AlertDescription>
        </Alert>
      )}

      {/* Listing deleted confirmation alert */}
      {state?.listingDeleted && (
        <Alert variant="success">
          <CheckCircle2 aria-hidden="true" />
          <AlertDescription>{t('listings:browse.listingDeleted')}</AlertDescription>
        </Alert>
      )}

      {/* Graceful degradation banner when Supabase is not configured */}
      {!isSupabaseConfigured && (
        <Alert variant="info">
          <Info aria-hidden="true" />
          <div>
            <AlertTitle>{t('listings:browse.notConfigured.title')}</AlertTitle>
            <AlertDescription>
              {t('listings:browse.notConfigured.description')}
            </AlertDescription>
          </div>
        </Alert>
      )}

      {/* Top Editorial Board Header + Active Filter Chips */}
      <section
        aria-labelledby="board-title"
        className="flex flex-col gap-3 border-b border-border pb-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-3">
            <h1
              id="board-title"
              className="font-heading text-2xl font-semibold tracking-[-0.015em] text-foreground sm:text-[28px]"
            >
              {t('common:browse.title')}
            </h1>
            <p
              aria-live="polite"
              aria-atomic="true"
              className="text-sm tabular-nums text-muted-foreground"
            >
              {isLoading
                ? t('listings:browse.loadingCount')
                : t('listings:browse.resultsCount', { count: totalCount })}
            </p>
          </div>

          {hasAnyActiveCriteria && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="cursor-pointer text-xs font-semibold text-foreground underline decoration-primary underline-offset-4 transition-colors duration-150 ease-out hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
            >
              {t('listings:filters.clearAll')}
            </button>
          )}
        </div>

        {/* Active Filter Chips */}
        {activeFilterPills.length > 0 && (
          <div
            className="flex flex-wrap items-center gap-2"
            aria-label={t('listings:browse.quickFiltersLabel')}
          >
            <span className="text-xs font-semibold tracking-[0.03em] text-muted-foreground">
              {t('listings:browse.activeLabel')}
            </span>
            {activeFilterPills.map((pill) => (
              <button
                key={pill.key}
                type="button"
                onClick={pill.onRemove}
                aria-label={t('listings:browse.removeFilter', {
                  label: pill.label,
                })}
                className={cn(
                  'inline-flex min-h-11 items-center gap-1.5 rounded-[4px] border px-2.5 py-1 text-xs font-semibold transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8 cursor-pointer',
                  pill.tone === 'offer'
                    ? 'border-offer-border bg-offer-bg text-offer-foreground hover:opacity-90'
                    : pill.tone === 'need'
                      ? 'border-need-border bg-need-bg text-need-foreground hover:opacity-90'
                      : 'border-border bg-secondary text-foreground hover:border-outline-hover',
                )}
              >
                <span className="max-w-[200px] truncate">{pill.label}</span>
                <X className="size-3.5 shrink-0" aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Mobile / Tablet Search + Filters Drawer Bar (< 1024px) */}
      <div className="flex items-center gap-2.5 rounded-[6px] border border-border bg-secondary p-3 lg:hidden">
        <div className="relative min-w-0 flex-1">
          <label htmlFor={mobileSearchInputId} className="sr-only">
            {t('listings:browse.searchLabel')}
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id={mobileSearchInputId}
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder={t('listings:browse.searchPlaceholder')}
            className="min-h-11 pr-10 pl-9"
            autoComplete="off"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                if (filters.q) {
                  updateFilters({ q: '' });
                }
              }}
              aria-label={t('listings:browse.clearSearch')}
              className="absolute top-1/2 right-1 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-[4px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() => setIsFilterSheetOpen(true)}
          className="min-h-11 shrink-0"
          aria-haspopup="dialog"
          aria-expanded={isFilterSheetOpen}
        >
          <SlidersHorizontal aria-hidden="true" />
          <span>{t('listings:filters.buttonLabel')}</span>
          {activeFilterCount > 0 && (
            <span className="inline-flex min-w-5 items-center justify-center rounded-[4px] bg-primary px-1.5 py-0.5 text-xs font-semibold tabular-nums text-primary-foreground">
              {activeFilterCount}
            </span>
          )}
        </Button>
      </div>

      {/* Main Responsive Workspace: Sticky 272px Warm Stone Sidebar (>= 1024px) + 3-Column Feed */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
        {/* Desktop Persistent Sticky Filter Sidebar */}
        <aside
          aria-label={t('listings:filters.sidebarLabel')}
          className="hidden lg:sticky lg:top-24 lg:block lg:w-[272px] lg:shrink-0"
        >
          <div className="flex flex-col gap-4 rounded-[6px] border border-border bg-secondary p-5">
            <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
              <h2 className="font-sans text-base font-semibold text-foreground">
                {t('listings:filters.sidebarTitle')}
              </h2>
              {hasAnyActiveCriteria && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="cursor-pointer text-xs font-semibold text-foreground underline decoration-primary underline-offset-4 transition-colors duration-150 ease-out hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {t('listings:filters.clearAll')}
                </button>
              )}
            </div>

            {/* Sidebar Keyword Search */}
            <div className="space-y-1.5">
              <label
                htmlFor={sidebarSearchInputId}
                className="text-xs font-semibold tracking-[0.03em] text-muted-foreground"
              >
                {t('listings:browse.searchLabel')}
              </label>
              <div className="relative flex items-center">
                <Search
                  className="pointer-events-none absolute left-3 size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id={sidebarSearchInputId}
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder={t('listings:browse.searchPlaceholder')}
                  className="pr-8 pl-9"
                  autoComplete="off"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput('');
                      if (filters.q) {
                        updateFilters({ q: '' });
                      }
                    }}
                    aria-label={t('listings:browse.clearSearch')}
                    className="absolute right-1.5 inline-flex size-7 items-center justify-center rounded-[4px] text-muted-foreground hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            <ListingsFilterControls
              filters={filters}
              onUpdateFilters={updateFilters}
              onClearAll={clearAllFilters}
              hasActiveFilters={hasAnyActiveCriteria}
              idPrefix="sidebar"
              showClearButton={false}
            />
          </div>
        </aside>

        {/* Feed Content Area */}
        <section
          aria-labelledby="browse-results-heading"
          className="min-w-0 flex-1 space-y-6"
        >
          <h2 id="browse-results-heading" className="sr-only">
            {t('listings:browse.resultsHeading')}
          </h2>

          {/* Error State */}
          {error && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <AlertTitle>{t('listings:browse.error.title')}</AlertTitle>
                  <AlertDescription>
                    {t('listings:browse.error.description')}
                  </AlertDescription>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={retry}
                  className="shrink-0 self-start sm:self-center"
                >
                  <RefreshCw aria-hidden="true" />
                  <span>{t('listings:browse.error.retry')}</span>
                </Button>
              </div>
            </Alert>
          )}

          {/* Loading State: 6-Card Skeleton Grid */}
          {isLoading && (
            <div
              className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3"
              aria-busy="true"
              aria-label={t('listings:browse.loadingCount')}
            >
              {Array.from({ length: SKELETON_COUNT }).map((_, index) => (
                <ListingCardSkeleton key={index} />
              ))}
            </div>
          )}

          {/* Actionable Empty State */}
          {!isLoading && !error && items.length === 0 && (
            <div className="flex flex-col items-center justify-center rounded-[6px] border border-dashed border-border bg-card px-6 py-12 text-center sm:py-16">
              <span className="mb-4 flex size-12 items-center justify-center rounded-[4px] border border-border bg-secondary text-primary">
                {hasAnyActiveCriteria ? (
                  <Search className="size-6" aria-hidden="true" />
                ) : (
                  <Sparkles className="size-6" aria-hidden="true" />
                )}
              </span>

              <h3 className="font-heading text-xl font-semibold tracking-tight text-foreground">
                {hasAnyActiveCriteria
                  ? t('listings:browse.emptyFiltered.title')
                  : t('listings:browse.emptyInitial.title')}
              </h3>

              <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                {hasAnyActiveCriteria
                  ? t('listings:browse.emptyFiltered.description')
                  : t('listings:browse.emptyInitial.description')}
              </p>

              <div className="mt-6 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
                {hasAnyActiveCriteria ? (
                  <>
                    <Button
                      type="button"
                      onClick={clearAllFilters}
                      className="w-full sm:w-auto"
                    >
                      <RotateCcw aria-hidden="true" />
                      <span>{t('listings:browse.emptyFiltered.clearFilters')}</span>
                    </Button>
                    <Button
                      asChild
                      variant="outline"
                      className="w-full sm:w-auto"
                    >
                      <Link to="/post">
                        <HandHeart aria-hidden="true" />
                        <span>{t('listings:browse.emptyFiltered.postNeed')}</span>
                      </Link>
                    </Button>
                  </>
                ) : (
                  <>
                    <Button asChild className="w-full sm:w-auto">
                      <Link to="/post">
                        <Gift aria-hidden="true" />
                        <span>{t('listings:browse.emptyInitial.postOffer')}</span>
                      </Link>
                    </Button>
                    <Button
                      asChild
                      variant="outline"
                      className="w-full sm:w-auto"
                    >
                      <Link to="/post">
                        <HandHeart aria-hidden="true" />
                        <span>{t('listings:browse.emptyInitial.postNeed')}</span>
                      </Link>
                    </Button>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Listings Card Grid */}
          {!isLoading && !error && items.length > 0 && (
            <>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((listing) => (
                  <ListingCard key={listing.id} listing={listing} />
                ))}
              </div>

              {/* Editorial Pagination */}
              {totalPages > 1 && (
                <nav
                  aria-label={t('listings:browse.pagination.navLabel')}
                  className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5"
                >
                  <Button
                    type="button"
                    variant="outline"
                    disabled={filters.page <= 1}
                    onClick={() => handlePageChange(filters.page - 1)}
                    className="min-h-11 sm:min-h-9"
                  >
                    <span aria-hidden="true">←</span>
                    <span>{t('listings:browse.pagination.previous')}</span>
                  </Button>

                  <div className="flex items-center gap-1.5">
                    {paginationPages.map((entry, index) =>
                      entry === 'ellipsis' ? (
                        <span
                          key={`ellipsis-${index}`}
                          className="px-2 text-sm text-muted-foreground"
                          aria-hidden="true"
                        >
                          …
                        </span>
                      ) : (
                        <button
                          key={entry}
                          type="button"
                          onClick={() => handlePageChange(entry)}
                          aria-current={filters.page === entry ? 'page' : undefined}
                          className={cn(
                            'inline-flex size-11 items-center justify-center rounded-[4px] border text-sm font-semibold tabular-nums transition-colors duration-150 ease-out cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:size-9',
                            filters.page === entry
                              ? 'border-foreground bg-foreground text-background'
                              : 'border-border bg-card text-foreground hover:border-outline-hover hover:bg-secondary',
                          )}
                        >
                          {entry}
                        </button>
                      ),
                    )}
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    disabled={filters.page >= totalPages}
                    onClick={() => handlePageChange(filters.page + 1)}
                    className="min-h-11 sm:min-h-9"
                  >
                    <span>{t('listings:browse.pagination.next')}</span>
                    <span aria-hidden="true">→</span>
                  </Button>
                </nav>
              )}
            </>
          )}
        </section>
      </div>

      {/* Mobile / Tablet Slide-Over Filter Sheet */}
      <ListingsFilterSheet
        open={isFilterSheetOpen}
        onClose={handleCloseFilterSheet}
        filters={filters}
        onUpdateFilters={updateFilters}
        onClearAll={clearAllFilters}
        hasActiveFilters={hasAnyActiveCriteria}
        totalCount={totalCount}
        isLoading={isLoading}
      />
    </div>
  );
}
