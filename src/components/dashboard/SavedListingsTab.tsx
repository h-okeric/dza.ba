import * as React from 'react';
import {
  AlertCircle,
  Bookmark,
  BookmarkX,
  Loader2,
  RefreshCw,
  Search,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ListingCard } from '@/components/listings/ListingCard';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { useSavedListings } from '@/hooks/useSavedListings';
import {
  fetchSavedListingsWithDetails,
  type SavedListingEntry,
} from '@/lib/saved-listings';
import { isSupabaseConfigured } from '@/lib/supabase';

export function SavedListingsTab() {
  const { t } = useTranslation(['profile', 'listings', 'common']);
  const { user } = useAuth();
  const { unsave } = useSavedListings();

  const [entries, setEntries] = React.useState<SavedListingEntry[]>([]);
  const [isLoading, setIsLoading] = React.useState(() =>
    Boolean(user && isSupabaseConfigured),
  );
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = React.useState(0);
  const [removingId, setRemovingId] = React.useState<string | null>(null);
  const [removeError, setRemoveError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!user || !isSupabaseConfigured) {
      return;
    }

    let isMounted = true;

    const load = async () => {
      setIsLoading(true);
      setLoadError(null);
      const result = await fetchSavedListingsWithDetails(user.id);
      if (!isMounted) {
        return;
      }
      setEntries(result.items);
      setLoadError(result.error);
      setIsLoading(false);
    };

    void load();

    return () => {
      isMounted = false;
    };
  }, [user, reloadNonce]);

  const handleCardSaveToggle = (listingId: string, nextSaved: boolean) => {
    if (!nextSaved) {
      setEntries((prev) => prev.filter((item) => item.listing_id !== listingId));
    }
  };

  const handleRemoveUnavailable = async (listingId: string) => {
    setRemoveError(null);
    setRemovingId(listingId);
    try {
      const ok = await unsave(listingId);
      if (ok) {
        setEntries((prev) =>
          prev.filter((item) => item.listing_id !== listingId),
        );
      } else {
        setRemoveError('profile:dashboard.savedListings.removeError');
      }
    } finally {
      setRemovingId(null);
    }
  };

  if (isLoading && Boolean(user && isSupabaseConfigured)) {
    return (
      <div
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        aria-busy="true"
      >
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-72 animate-pulse rounded-xl border border-border bg-card"
          />
        ))}
      </div>
    );
  }

  if (loadError) {
    return (
      <Alert variant="destructive">
        <AlertCircle aria-hidden="true" />
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <AlertTitle>
              {t('profile:dashboard.savedListings.error.title')}
            </AlertTitle>
            <AlertDescription>
              {t('profile:dashboard.savedListings.error.description')}
            </AlertDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setReloadNonce((n) => n + 1)}
            className="min-h-11 shrink-0 self-start sm:min-h-9 sm:self-center"
          >
            <RefreshCw aria-hidden="true" />
            <span>{t('profile:dashboard.savedListings.error.retry')}</span>
          </Button>
        </div>
      </Alert>
    );
  }

  if (entries.length === 0) {
    return (
      <Card className="text-center">
        <CardHeader className="items-center gap-2.5">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
            <Bookmark className="size-6" aria-hidden="true" />
          </span>
          <h3 className="text-lg font-semibold text-foreground">
            {t('profile:dashboard.savedListings.empty.title')}
          </h3>
          <CardDescription className="max-w-md">
            {t('profile:dashboard.savedListings.empty.description')}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center">
          <Button asChild size="lg">
            <Link to="/browse">
              <Search aria-hidden="true" />
              <span>{t('profile:dashboard.savedListings.empty.browseCta')}</span>
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {removeError && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{t(removeError)}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {entries.map((entry) => {
          if (entry.listing) {
            return (
              <ListingCard
                key={entry.listing_id}
                listing={entry.listing}
                onSaveToggleSuccess={handleCardSaveToggle}
              />
            );
          }

          const isRemoving = removingId === entry.listing_id;

          return (
            <Card
              key={entry.listing_id}
              className="flex h-full flex-col justify-between border-dashed"
            >
              <CardHeader className="space-y-2.5">
                <Badge
                  variant="outline"
                  className="border-border bg-muted text-muted-foreground"
                >
                  {t('profile:dashboard.savedListings.unavailable.badge')}
                </Badge>
                <h3 className="text-base font-semibold text-foreground">
                  {t('profile:dashboard.savedListings.unavailable.title')}
                </h3>
                <CardDescription>
                  {t('profile:dashboard.savedListings.unavailable.description')}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isRemoving}
                  onClick={() => void handleRemoveUnavailable(entry.listing_id)}
                  className="min-h-11 w-full sm:min-h-9"
                >
                  {isRemoving ? (
                    <Loader2 className="animate-spin" aria-hidden="true" />
                  ) : (
                    <BookmarkX aria-hidden="true" />
                  )}
                  <span>
                    {isRemoving
                      ? t('profile:dashboard.savedListings.unavailable.removing')
                      : t(
                          'profile:dashboard.savedListings.unavailable.removeButton',
                        )}
                  </span>
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
