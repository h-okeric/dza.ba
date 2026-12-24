import { useCallback, useId, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Gift,
  Globe,
  HandHeart,
  Info,
  Package,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Wrench,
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
  onRemove: () => void;
}

const SKELETON_COUNT = 6;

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
  const searchInputId = useId();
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

  return (
    <div
      ref={feedTopRef}
      className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10"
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

      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {t('common:browse.title')}
          </h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            {t('common:browse.description')}
          </p>
        </div>

        <Button asChild className="hidden sm:inline-flex shrink-0">
          <Link to="/post">
            <PlusCircle aria-hidden="true" />
            <span>{t('common:nav.postListing')}</span>
          </Link>
        </Button>
      </div>

      {/* Top Search & Quick-Filter Bar (All Viewports) */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3.5 shadow-xs sm:p-4">
        <div className="flex items-center gap-2.5">
          <div className="relative min-w-0 flex-1">
            <label htmlFor={searchInputId} className="sr-only">
              {t('listings:browse.searchLabel')}
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id={searchInputId}
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder={t('listings:browse.searchPlaceholder')}
              className="min-h-11 pr-12 pl-10 sm:pr-10"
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
                className="absolute top-1/2 right-0.5 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:right-1.5 sm:size-8 cursor-pointer"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Mobile / Tablet Filters Drawer Trigger (< 1024px) */}
          <Button
            type="button"
            variant="outline"
            onClick={() => setIsFilterSheetOpen(true)}
            className="min-h-11 shrink-0 lg:hidden"
            aria-haspopup="dialog"
            aria-expanded={isFilterSheetOpen}
          >
            <SlidersHorizontal aria-hidden="true" />
            <span>{t('listings:filters.buttonLabel')}</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-xs font-semibold text-primary-foreground">
                {activeFilterCount}
              </span>
            )}
          </Button>
        </div>

        {/* Horizontal scrollable quick-filter chips */}
        <div
          className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-0.5"
          role="group"
          aria-label={t('listings:browse.quickFiltersLabel')}
        >
          {/* All / Offers / Needs */}
          <button
            type="button"
            aria-pressed={filters.type === ''}
            onClick={() => updateFilters({ type: '' })}
            className={cn(
              'inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium whitespace-nowrap transition-colors sm:min-h-9 cursor-pointer',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
              filters.type === ''
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-background text-foreground hover:bg-accent hover:text-accent-foreground',
            )}
          >
            <span>{t('listings:filters.all')}</span>
          </button>

          <button
            type="button"
            aria-pressed={filters.type === 'offer'}
            onClick={() =>
              updateFilters({ type: filters.type === 'offer' ? '' : 'offer' })
            }
            className={cn(
              'inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium whitespace-nowrap transition-colors sm:min-h-9 cursor-pointer',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
              filters.type === 'offer'
                ? 'border-offer-border bg-offer-bg text-offer-foreground'
                : 'border-border bg-background text-foreground hover:bg-accent hover:text-accent-foreground',
            )}
          >
            <Gift className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{t('listings:filters.offers')}</span>
          </button>

          <button
            type="button"
            aria-pressed={filters.type === 'need'}
            onClick={() =>
              updateFilters({ type: filters.type === 'need' ? '' : 'need' })
            }
            className={cn(
              'inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium whitespace-nowrap transition-colors sm:min-h-9 cursor-pointer',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
              filters.type === 'need'
                ? 'border-need-border bg-need-bg text-need-foreground'
                : 'border-border bg-background text-foreground hover:bg-accent hover:text-accent-foreground',
            )}
          >
            <HandHeart className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{t('listings:filters.needs')}</span>
          </button>

          <span
            className="mx-0.5 h-5 w-px shrink-0 bg-border"
            aria-hidden="true"
          />

          {/* Goods / Services */}
          <button
            type="button"
            aria-pressed={filters.kind === 'goods'}
            onClick={() =>
              updateFilters({ kind: filters.kind === 'goods' ? '' : 'goods' })
            }
            className={cn(
              'inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium whitespace-nowrap transition-colors sm:min-h-9 cursor-pointer',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
              filters.kind === 'goods'
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-background text-foreground hover:bg-accent hover:text-accent-foreground',
            )}
          >
            <Package className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{t('common:listings.kinds.goods')}</span>
          </button>

          <button
            type="button"
            aria-pressed={filters.kind === 'service'}
            onClick={() =>
              updateFilters({
                kind: filters.kind === 'service' ? '' : 'service',
              })
            }
            className={cn(
              'inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium whitespace-nowrap transition-colors sm:min-h-9 cursor-pointer',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
              filters.kind === 'service'
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-background text-foreground hover:bg-accent hover:text-accent-foreground',
            )}
          >
            <Wrench className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{t('listings:filters.services')}</span>
          </button>

          <span
            className="mx-0.5 h-5 w-px shrink-0 bg-border"
            aria-hidden="true"
          />

          {/* Online / Remote */}
          <button
            type="button"
            aria-pressed={filters.remote}
            onClick={() => updateFilters({ remote: !filters.remote })}
            className={cn(
              'inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium whitespace-nowrap transition-colors sm:min-h-9 cursor-pointer',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
              filters.remote
                ? 'border-primary bg-accent text-accent-foreground'
                : 'border-border bg-background text-foreground hover:bg-accent hover:text-accent-foreground',
            )}
          >
            <Globe className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{t('common:listings.onlineRemote')}</span>
          </button>
        </div>
      </div>

      {/* Main Responsive Layout: Sticky Sidebar (>= 1024px) + Feed */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
        {/* Desktop Persistent Sticky Filter Sidebar */}
        <aside
          aria-label={t('listings:filters.sidebarLabel')}
          className="hidden lg:sticky lg:top-20 lg:block lg:w-72 lg:shrink-0"
        >
          <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
            <div className="mb-4 flex items-center justify-between gap-2 border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal
                  className="size-4 text-primary"
                  aria-hidden="true"
                />
                <h2 className="text-base font-semibold tracking-tight text-foreground">
                  {t('listings:filters.sidebarTitle')}
                </h2>
              </div>
              {activeFilterCount > 0 && (
                <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-primary/15 px-2 py-0.5 text-xs font-semibold text-primary">
                  {activeFilterCount}
                </span>
              )}
            </div>

            <ListingsFilterControls
              filters={filters}
              onUpdateFilters={updateFilters}
              onClearAll={clearAllFilters}
              hasActiveFilters={hasAnyActiveCriteria}
              idPrefix="sidebar"
              showClearButton
            />
          </div>
        </aside>

        {/* Feed Content Area */}
        <section aria-labelledby="browse-results-heading" className="min-w-0 flex-1 space-y-5">
          <h2 id="browse-results-heading" className="sr-only">
            {t('listings:browse.resultsHeading')}
          </h2>

          {/* Result Count (aria-live) & Active Filter Pills */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p
                aria-live="polite"
                aria-atomic="true"
                className="text-sm font-medium text-muted-foreground"
              >
                {isLoading
                  ? t('listings:browse.loadingCount')
                  : t('listings:browse.resultsCount', { count: totalCount })}
              </p>

              {hasAnyActiveCriteria && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={clearAllFilters}
                  className="min-h-11 px-3 py-1 text-xs text-muted-foreground hover:text-foreground sm:min-h-8 sm:px-2"
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  <span>{t('listings:filters.clearAll')}</span>
                </Button>
              )}
            </div>

            {activeFilterPills.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {activeFilterPills.map((pill) => (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={pill.onRemove}
                    aria-label={t('listings:browse.removeFilter', {
                      label: pill.label,
                    })}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-3.5 py-1 text-xs font-medium text-secondary-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8 sm:px-3 cursor-pointer"
                  >
                    <span className="max-w-[200px] truncate">{pill.label}</span>
                    <X className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}
          </div>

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
              className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3"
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
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 py-12 text-center shadow-xs sm:py-16">
              <span className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
                {hasAnyActiveCriteria ? (
                  <Search className="size-7" aria-hidden="true" />
                ) : (
                  <Sparkles className="size-7" aria-hidden="true" />
                )}
              </span>

              <h3 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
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
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((listing) => (
                  <ListingCard key={listing.id} listing={listing} />
                ))}
              </div>

              {/* Pagination */}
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
                    className="min-h-11 sm:min-h-10"
                  >
                    <ChevronLeft aria-hidden="true" />
                    <span>{t('listings:browse.pagination.previous')}</span>
                  </Button>

                  <span className="text-sm font-medium text-muted-foreground">
                    {t('listings:browse.pagination.pageOf', {
                      page: filters.page,
                      total: totalPages,
                    })}
                  </span>

                  <Button
                    type="button"
                    variant="outline"
                    disabled={filters.page >= totalPages}
                    onClick={() => handlePageChange(filters.page + 1)}
                    className="min-h-11 sm:min-h-10"
                  >
                    <span>{t('listings:browse.pagination.next')}</span>
                    <ChevronRight aria-hidden="true" />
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
