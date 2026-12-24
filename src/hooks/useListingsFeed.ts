import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { isCityInRegion } from '@/data/bih-locations';
import { isCategoryForKind } from '@/data/listing-categories';
import {
  DEFAULT_FEED_FILTERS,
  PAGE_SIZE,
  countActiveFilters,
  fetchListingsFeed,
  parseFiltersFromSearchParams,
  serializeFiltersToSearchParams,
  type FeedListing,
  type ListingsFeedFilters,
} from '@/lib/listings-feed';
import { isSupabaseConfigured } from '@/lib/supabase';

const SEARCH_DEBOUNCE_MS = 300;

interface FeedFetchState {
  requestKey: string;
  items: FeedListing[];
  totalCount: number;
  error: string | null;
}

export interface UseListingsFeedReturn {
  filters: ListingsFeedFilters;
  searchInput: string;
  setSearchInput: (value: string) => void;
  updateFilters: (patch: Partial<Omit<ListingsFeedFilters, 'page'>>) => void;
  setPage: (page: number) => void;
  clearAllFilters: () => void;
  items: FeedListing[];
  totalCount: number;
  totalPages: number;
  isLoading: boolean;
  error: string | null;
  retry: () => void;
  activeFilterCount: number;
  hasAnyActiveCriteria: boolean;
  isSupabaseConfigured: boolean;
}

export function useListingsFeed(): UseListingsFeedReturn {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo(
    () => parseFiltersFromSearchParams(searchParams),
    [searchParams],
  );

  const [searchDraft, setSearchDraft] = useState<{
    syncedQuery: string;
    value: string;
  }>({
    syncedQuery: filters.q,
    value: filters.q,
  });

  const searchInput =
    searchDraft.syncedQuery === filters.q ? searchDraft.value : filters.q;

  const [reloadToken, setReloadToken] = useState<number>(0);

  const activeRequestKey = useMemo(
    () => `${serializeFiltersToSearchParams(filters).toString()}::${reloadToken}`,
    [filters, reloadToken],
  );

  const [feedState, setFeedState] = useState<FeedFetchState>({
    requestKey: isSupabaseConfigured ? '' : activeRequestKey,
    items: [],
    totalCount: 0,
    error: null,
  });

  const requestIdRef = useRef<number>(0);

  const commitFilters = useCallback(
    (next: ListingsFeedFilters, options?: { replace?: boolean }) => {
      const nextParams = serializeFiltersToSearchParams(next);
      setSearchParams(nextParams, { replace: options?.replace ?? false });
    },
    [setSearchParams],
  );

  // Debounce searchInput -> URL `q`
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === filters.q) {
      return;
    }

    const timer = window.setTimeout(() => {
      const next: ListingsFeedFilters = {
        ...filters,
        q: trimmed,
        page: 1,
      };
      setSearchDraft({ syncedQuery: trimmed, value: trimmed });
      commitFilters(next, { replace: true });
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [searchInput, filters, commitFilters]);

  const setSearchInput = useCallback(
    (value: string) => {
      setSearchDraft({ syncedQuery: filters.q, value });
    },
    [filters.q],
  );

  const updateFilters = useCallback(
    (patch: Partial<Omit<ListingsFeedFilters, 'page'>>) => {
      const next: ListingsFeedFilters = {
        ...filters,
        ...patch,
        page: 1,
      };

      // If `q` was explicitly updated (e.g., removing the search pill), sync immediately
      if (patch.q !== undefined) {
        const trimmedQ = patch.q.trim();
        next.q = trimmedQ;
        setSearchDraft({ syncedQuery: trimmedQ, value: trimmedQ });
      }

      // If `kind` changed, clear incompatible category and clear condition for services
      if (patch.kind !== undefined && patch.kind !== filters.kind) {
        if (next.kind && next.category && !isCategoryForKind(next.kind, next.category)) {
          next.category = '';
        }
        if (next.kind === 'service') {
          next.condition = '';
        }
      }

      // If `region` changed, clear city unless explicitly provided and valid in the new region
      if (patch.region !== undefined && patch.region !== filters.region) {
        if (!next.region) {
          next.city = '';
        } else if (!next.city || !isCityInRegion(next.region, next.city)) {
          next.city = '';
        }
      }

      commitFilters(next);
    },
    [filters, commitFilters],
  );

  const setPage = useCallback(
    (page: number) => {
      const safePage = Math.max(1, Math.floor(page));
      if (safePage === filters.page) {
        return;
      }
      commitFilters({ ...filters, page: safePage });
    },
    [filters, commitFilters],
  );

  const clearAllFilters = useCallback(() => {
    setSearchDraft({ syncedQuery: '', value: '' });
    commitFilters(DEFAULT_FEED_FILTERS);
  }, [commitFilters]);

  const retry = useCallback(() => {
    setReloadToken((prev) => prev + 1);
  }, []);

  // Fetch listings whenever URL-synced filters or reloadToken change
  useEffect(() => {
    if (!isSupabaseConfigured) {
      return;
    }

    const currentRequestId = requestIdRef.current + 1;
    requestIdRef.current = currentRequestId;

    fetchListingsFeed(filters)
      .then((result) => {
        if (requestIdRef.current !== currentRequestId) {
          return;
        }

        const computedTotalPages = Math.max(
          1,
          Math.ceil(result.totalCount / PAGE_SIZE),
        );

        if (
          filters.page > 1 &&
          (result.outOfRange || filters.page > computedTotalPages)
        ) {
          const clampedPage =
            result.totalCount > 0 && computedTotalPages < filters.page
              ? computedTotalPages
              : 1;
          commitFilters({ ...filters, page: clampedPage }, { replace: true });
          return;
        }

        setFeedState({
          requestKey: activeRequestKey,
          items: result.items,
          totalCount: result.totalCount,
          error: null,
        });
      })
      .catch((err: unknown) => {
        if (requestIdRef.current !== currentRequestId) {
          return;
        }
        const message =
          err instanceof Error && err.message
            ? err.message
            : 'Failed to load listings';
        setFeedState({
          requestKey: activeRequestKey,
          items: [],
          totalCount: 0,
          error: message,
        });
      });
  }, [filters, activeRequestKey, commitFilters]);

  const isLoading = isSupabaseConfigured && feedState.requestKey !== activeRequestKey;
  const items = isSupabaseConfigured ? feedState.items : [];
  const totalCount = isSupabaseConfigured ? feedState.totalCount : 0;
  const error = isSupabaseConfigured ? feedState.error : null;

  const activeFilterCount = useMemo(
    () => countActiveFilters(filters, { includeSearch: false }),
    [filters],
  );

  const hasAnyActiveCriteria = useMemo(
    () => countActiveFilters(filters, { includeSearch: true }) > 0,
    [filters],
  );

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  return {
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
  };
}
