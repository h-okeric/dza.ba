import * as React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Info,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ListingCard } from '@/components/listings/ListingCard';
import { ListingCardSkeleton } from '@/components/listings/ListingCardSkeleton';
import { MissionTrigger } from '@/components/safety/MissionDialog';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { BIH_REGIONS } from '@/data/bih-locations';
import {
  DEFAULT_FEED_FILTERS,
  fetchListingsFeed,
  type FeedListing,
} from '@/lib/listings-feed';
import { isSupabaseConfigured } from '@/lib/supabase';
import { cn } from '@/lib/utils';
import type { BihRegion, ListingCategory, ListingType } from '@/types/database';

interface HomeLocationState {
  accountDeleted?: boolean;
}

const FEATURED_CATEGORIES: readonly ListingCategory[] = [
  'furniture_home',
  'clothing_footwear',
  'school_books',
  'tutoring_education',
  'repairs_maintenance',
  'transport_moving',
  'baby_kids',
  'food_hygiene',
] as const;

const LATEST_LIMIT = 6;

export function HomePage() {
  const { t } = useTranslation(['common', 'listings']);
  const location = useLocation();
  const navigate = useNavigate();

  const locationState = (location.state as HomeLocationState | null) ?? null;
  const [showAccountDeleted, setShowAccountDeleted] = React.useState<boolean>(() =>
    Boolean(locationState?.accountDeleted),
  );

  // Quick search & filter bar state
  const [query, setQuery] = React.useState('');
  const [region, setRegion] = React.useState<'' | BihRegion>('');
  const [listingType, setListingType] = React.useState<'' | ListingType>('');

  // Latest on the Board live state
  const [latestItems, setLatestItems] = React.useState<FeedListing[]>([]);
  const [isLoadingLatest, setIsLoadingLatest] = React.useState<boolean>(
    isSupabaseConfigured,
  );

  React.useEffect(() => {
    if (locationState?.accountDeleted) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [locationState?.accountDeleted, location.pathname, navigate]);

  React.useEffect(() => {
    if (!isSupabaseConfigured) {
      return;
    }

    let isMounted = true;

    const loadLatest = async () => {
      try {
        const result = await fetchListingsFeed(DEFAULT_FEED_FILTERS);
        if (isMounted) {
          setLatestItems(result.items.slice(0, LATEST_LIMIT));
        }
      } catch {
        if (isMounted) {
          setLatestItems([]);
        }
      } finally {
        if (isMounted) {
          setIsLoadingLatest(false);
        }
      }
    };

    void loadLatest();

    return () => {
      isMounted = false;
    };
  }, []);

  const navigateToBrowse = React.useCallback(
    (overrides?: { q?: string; region?: '' | BihRegion; type?: '' | ListingType }) => {
      const params = new URLSearchParams();
      const nextQ = (overrides?.q ?? query).trim();
      const nextRegion = overrides?.region ?? region;
      const nextType = overrides?.type ?? listingType;

      if (nextQ) params.set('q', nextQ);
      if (nextRegion) params.set('region', nextRegion);
      if (nextType) params.set('type', nextType);

      const search = params.toString();
      navigate(search ? `/browse?${search}` : '/browse');
    },
    [navigate, query, region, listingType],
  );

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    navigateToBrowse();
  };

  const typeOptions: ReadonlyArray<{ value: '' | ListingType; label: string }> = [
    { value: '', label: t('common:home.searchBar.allTypes') },
    { value: 'offer', label: t('common:home.searchBar.offerType') },
    { value: 'need', label: t('common:home.searchBar.needType') },
  ];

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Preserved post-account-deletion confirmation banner */}
      {showAccountDeleted && (
        <Alert variant="success" role="status" className="items-start">
          <CheckCircle2 aria-hidden="true" />
          <div className="flex-1">
            <AlertTitle>{t('common:home.accountDeletedTitle')}</AlertTitle>
            <AlertDescription>
              {t('common:home.accountDeletedDescription')}
            </AlertDescription>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setShowAccountDeleted(false)}
            aria-label={t('common:home.dismissNotice')}
            className="-mt-1 -mr-1 min-h-11 min-w-11 shrink-0 sm:min-h-8 sm:min-w-8"
          >
            <X className="size-4" aria-hidden="true" />
          </Button>
        </Alert>
      )}

      {/* Compact Editorial Hero */}
      <section
        aria-labelledby="hero-heading"
        className="grid grid-cols-1 items-end gap-5 border-b border-border pb-6 lg:grid-cols-12 lg:gap-8 lg:pb-8"
      >
        <div className="flex flex-col gap-3 lg:col-span-8">
          <h1
            id="hero-heading"
            className="font-heading text-[30px] font-semibold leading-[1.18] tracking-[-0.02em] text-foreground text-balance sm:text-[40px] sm:leading-[1.15]"
          >
            {t('common:home.title')}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            <span>{t('common:home.subtitle')}</span>{' '}
            <MissionTrigger
              label={`${t('common:home.readFullMission')} →`}
              className="font-medium whitespace-nowrap"
            />
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center lg:col-span-4 lg:justify-end">
          <Button asChild size="lg" className="w-full sm:w-auto">
            <Link to="/post">
              <Plus aria-hidden="true" />
              <span>{t('common:home.postCta')}</span>
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
            <Link to="/browse">{t('common:home.browseCta')}</Link>
          </Button>
        </div>
      </section>

      {/* Search & Quick Filter Bar + Category Chips Strip */}
      <section
        aria-label={t('common:home.searchBar.label')}
        className="flex flex-col gap-4"
      >
        <form
          onSubmit={handleSearchSubmit}
          className="grid grid-cols-1 items-center gap-3 rounded-[6px] border border-border bg-secondary p-3 sm:p-4 lg:grid-cols-12"
        >
          {/* Keyword Search */}
          <div className="relative flex items-center lg:col-span-5">
            <Search
              className="pointer-events-none absolute left-3 size-4 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label={t('listings:browse.searchLabel')}
              placeholder={t('common:home.searchBar.placeholder')}
              className="min-h-11 w-full rounded-[4px] border border-input bg-card py-2 pr-3 pl-9 text-sm text-foreground transition-colors duration-150 ease-out placeholder:text-muted-foreground hover:border-outline-hover focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
            />
          </div>

          {/* BiH Region Dropdown */}
          <div className="lg:col-span-4">
            <Select
              aria-label={t('common:home.searchBar.regionLabel')}
              value={region}
              onChange={(event) => {
                const nextRegion = event.target.value as '' | BihRegion;
                setRegion(nextRegion);
              }}
              className="min-h-11"
            >
              <option value="">{t('common:home.searchBar.allRegions')}</option>
              {BIH_REGIONS.map((regionOption) => (
                <option key={regionOption.key} value={regionOption.key}>
                  {t(`common:regions.${regionOption.key}`)}
                </option>
              ))}
            </Select>
          </div>

          {/* All / Offer / Need Segmented Switch */}
          <div className="flex items-center gap-2 lg:col-span-3">
            <div
              role="group"
              aria-label={t('common:home.searchBar.typeLabel')}
              className="grid min-h-11 flex-1 grid-cols-3 overflow-hidden rounded-[4px] border border-border bg-card"
            >
              {typeOptions.map((option, index) => {
                const isActive = listingType === option.value;
                return (
                  <button
                    key={option.value || 'all'}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => {
                      setListingType(option.value);
                      navigateToBrowse({ type: option.value });
                    }}
                    className={cn(
                      'px-2 py-1.5 text-xs font-semibold transition-colors duration-150 ease-out cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
                      index > 0 && 'border-l border-border',
                      isActive
                        ? 'bg-foreground text-background'
                        : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
            <Button
              type="submit"
              size="icon"
              aria-label={t('common:home.searchBar.submit')}
              className="min-h-11 min-w-11 shrink-0"
            >
              <Search className="size-4" aria-hidden="true" />
            </Button>
          </div>
        </form>

        {/* Horizontal Scrollable Category Chips Strip */}
        <div
          className="flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible"
          role="navigation"
          aria-label={t('common:home.categories.label')}
        >
          <Link
            to="/browse"
            className="inline-flex min-h-11 shrink-0 items-center rounded-[4px] border border-foreground bg-foreground px-3 py-1.5 text-xs font-semibold text-background transition-colors duration-150 ease-out hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9"
          >
            {t('common:home.categories.all')}
          </Link>

          {FEATURED_CATEGORIES.map((categoryKey) => (
            <Link
              key={categoryKey}
              to={`/browse?category=${categoryKey}`}
              className="inline-flex min-h-11 shrink-0 items-center rounded-[4px] border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition-colors duration-150 ease-out hover:border-outline-hover hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9"
            >
              {t(`listings:categories.${categoryKey}`)}
            </Link>
          ))}
        </div>
      </section>

      {/* Main Section: Latest on the Board */}
      <section aria-labelledby="board-heading" className="flex flex-col gap-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-border pb-3">
          <div className="flex flex-wrap items-baseline gap-3">
            <h2
              id="board-heading"
              className="font-heading text-2xl font-semibold tracking-[-0.015em] text-foreground sm:text-[28px]"
            >
              {t('common:home.latest.heading')}
            </h2>
            {!isLoadingLatest && isSupabaseConfigured && (
              <span className="text-xs font-medium tabular-nums text-muted-foreground sm:text-sm">
                {t('common:home.latest.showingCount', {
                  count: latestItems.length,
                })}
              </span>
            )}
          </div>

          <Link
            to="/browse"
            className="inline-flex items-center gap-1 text-sm font-semibold text-foreground underline decoration-primary underline-offset-4 transition-colors duration-150 ease-out hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span>{t('common:home.latest.viewAll')}</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        {/* Loading State */}
        {isLoadingLatest && (
          <div
            className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
            aria-busy="true"
            aria-label={t('listings:browse.loadingCount')}
          >
            {Array.from({ length: LATEST_LIMIT }).map((_, index) => (
              <ListingCardSkeleton key={index} />
            ))}
          </div>
        )}

        {/* Unconfigured Supabase State */}
        {!isLoadingLatest && !isSupabaseConfigured && (
          <Alert variant="info">
            <Info aria-hidden="true" />
            <div>
              <AlertTitle>{t('common:home.latest.notConfiguredTitle')}</AlertTitle>
              <AlertDescription>
                {t('common:home.latest.notConfiguredDescription')}
              </AlertDescription>
            </div>
          </Alert>
        )}

        {/* Empty State */}
        {!isLoadingLatest && isSupabaseConfigured && latestItems.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-[6px] border border-dashed border-border bg-card px-6 py-12 text-center">
            <span className="mb-3 flex size-12 items-center justify-center rounded-[4px] border border-border bg-secondary text-primary">
              <Sparkles className="size-6" aria-hidden="true" />
            </span>
            <h3 className="font-heading text-xl font-semibold text-foreground">
              {t('common:home.latest.emptyTitle')}
            </h3>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
              {t('common:home.latest.emptyDescription')}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <Button asChild>
                <Link to="/post">
                  <Plus aria-hidden="true" />
                  <span>{t('common:home.postCta')}</span>
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/browse">{t('common:home.browseCta')}</Link>
              </Button>
            </div>
          </div>
        )}

        {/* Live 3-Column Community Grid */}
        {!isLoadingLatest && latestItems.length > 0 && (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {latestItems.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
