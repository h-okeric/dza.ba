import * as React from 'react';
import { useAuth } from '@/hooks/useAuth';
import {
  fetchSavedListingIds,
  saveListing,
  unsaveListing,
} from '@/lib/saved-listings';
import { isSupabaseConfigured } from '@/lib/supabase';

export interface SavedListingsContextValue {
  savedIds: Set<string>;
  loading: boolean;
  isSaved: (listingId: string) => boolean;
  toggleSave: (listingId: string) => Promise<boolean>;
  unsave: (listingId: string) => Promise<boolean>;
  refresh: () => Promise<void>;
}

const EMPTY_SET: Set<string> = new Set();

// eslint-disable-next-line react-refresh/only-export-components
export const SavedListingsContext =
  React.createContext<SavedListingsContextValue | null>(null);

export function SavedListingsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  const [savedState, setSavedState] = React.useState<{
    userId: string | null;
    ids: Set<string>;
    loading: boolean;
  }>({
    userId: null,
    ids: EMPTY_SET,
    loading: false,
  });

  const activeUserIdRef = React.useRef<string | null>(null);
  const pendingIdsRef = React.useRef<Set<string>>(new Set());

  const refresh = React.useCallback(async () => {
    const userId = user?.id ?? null;
    activeUserIdRef.current = userId;

    if (!userId || !isSupabaseConfigured) {
      setSavedState({ userId: null, ids: EMPTY_SET, loading: false });
      return;
    }

    setSavedState((prev) => ({
      userId,
      ids: prev.userId === userId ? prev.ids : EMPTY_SET,
      loading: true,
    }));

    const ids = await fetchSavedListingIds(userId);
    if (activeUserIdRef.current === userId) {
      setSavedState({ userId, ids, loading: false });
    }
  }, [user?.id]);

  React.useEffect(() => {
    const userId = user?.id ?? null;
    activeUserIdRef.current = userId;

    if (!userId || !isSupabaseConfigured) {
      return;
    }

    let isMounted = true;

    const load = async () => {
      setSavedState((prev) => ({
        userId,
        ids: prev.userId === userId ? prev.ids : EMPTY_SET,
        loading: true,
      }));

      const ids = await fetchSavedListingIds(userId);
      if (isMounted && activeUserIdRef.current === userId) {
        setSavedState({ userId, ids, loading: false });
      }
    };

    void load();

    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  const savedIds =
    user && isSupabaseConfigured && savedState.userId === user.id
      ? savedState.ids
      : EMPTY_SET;

  const loading =
    Boolean(user && isSupabaseConfigured) &&
    (savedState.userId !== user?.id || savedState.loading);

  const isSaved = React.useCallback(
    (listingId: string) => savedIds.has(listingId),
    [savedIds],
  );

  const toggleSave = React.useCallback(
    async (listingId: string): Promise<boolean> => {
      const userId = user?.id;
      if (!userId || !isSupabaseConfigured) {
        return false;
      }

      if (pendingIdsRef.current.has(listingId)) {
        return false;
      }

      pendingIdsRef.current.add(listingId);

      const wasSaved = savedState.userId === userId && savedState.ids.has(listingId);

      // Optimistic update
      setSavedState((prev) => {
        const base = prev.userId === userId ? prev.ids : new Set<string>();
        const next = new Set(base);
        if (wasSaved) {
          next.delete(listingId);
        } else {
          next.add(listingId);
        }
        return { userId, ids: next, loading: false };
      });

      try {
        const result = wasSaved
          ? await unsaveListing(userId, listingId)
          : await saveListing(userId, listingId);

        if (result.error) {
          // Rollback on error
          if (activeUserIdRef.current === userId) {
            setSavedState((prev) => {
              if (prev.userId !== userId) {
                return prev;
              }
              const rolledBack = new Set(prev.ids);
              if (wasSaved) {
                rolledBack.add(listingId);
              } else {
                rolledBack.delete(listingId);
              }
              return { userId, ids: rolledBack, loading: false };
            });
          }
          return false;
        }

        return true;
      } finally {
        pendingIdsRef.current.delete(listingId);
      }
    },
    [user?.id, savedState],
  );

  const unsave = React.useCallback(
    async (listingId: string): Promise<boolean> => {
      const userId = user?.id;
      if (!userId || !isSupabaseConfigured) {
        return false;
      }

      if (pendingIdsRef.current.has(listingId)) {
        return false;
      }

      pendingIdsRef.current.add(listingId);

      const wasSaved =
        savedState.userId === userId && savedState.ids.has(listingId);

      // Optimistically remove from local set
      if (wasSaved) {
        setSavedState((prev) => {
          if (prev.userId !== userId) {
            return prev;
          }
          const next = new Set(prev.ids);
          next.delete(listingId);
          return { userId, ids: next, loading: false };
        });
      }

      try {
        const result = await unsaveListing(userId, listingId);

        if (result.error) {
          if (wasSaved && activeUserIdRef.current === userId) {
            setSavedState((prev) => {
              if (prev.userId !== userId) {
                return prev;
              }
              const rolledBack = new Set(prev.ids);
              rolledBack.add(listingId);
              return { userId, ids: rolledBack, loading: false };
            });
          }
          return false;
        }

        return true;
      } finally {
        pendingIdsRef.current.delete(listingId);
      }
    },
    [user?.id, savedState],
  );

  const value = React.useMemo<SavedListingsContextValue>(
    () => ({
      savedIds,
      loading,
      isSaved,
      toggleSave,
      unsave,
      refresh,
    }),
    [savedIds, loading, isSaved, toggleSave, unsave, refresh],
  );

  return (
    <SavedListingsContext.Provider value={value}>
      {children}
    </SavedListingsContext.Provider>
  );
}
