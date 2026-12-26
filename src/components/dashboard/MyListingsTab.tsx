import * as React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Gift,
  Globe,
  HandHeart,
  Loader2,
  MapPin,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  Wrench,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { DeleteListingDialog } from '@/components/listings/DeleteListingDialog';
import { ListingCategoryIcon } from '@/components/listings/ListingCategoryIcon';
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
import {
  canRenewListing,
  getEffectiveStatus,
  isEffectivelyExpired,
  isExpiringSoon,
  isExpiresAtInPast,
} from '@/lib/listing-detail';
import { removeListingImagesFromStorage } from '@/lib/listing-storage';
import { fetchMyListings } from '@/lib/profiles';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';
import type { Listing, ListingStatus } from '@/types/database';

type FilterKey = 'all' | ListingStatus;
type ManageableStatus = 'active' | 'reserved' | 'fulfilled';

const FILTER_KEYS: readonly FilterKey[] = [
  'all',
  'active',
  'reserved',
  'fulfilled',
  'expired',
];

function formatCalendarDate(isoDate: string, language: string): string {
  const timestamp = Date.parse(isoDate);
  if (Number.isNaN(timestamp)) {
    return '';
  }

  const locale = language.startsWith('bs') ? 'bs-BA' : 'en-GB';
  try {
    return new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(timestamp));
  } catch {
    return new Date(timestamp).toLocaleDateString();
  }
}

function getStatusBadgeClasses(status: ListingStatus): string {
  switch (status) {
    case 'active':
      return 'border-offer-border bg-offer-bg/70 text-offer-foreground';
    case 'reserved':
      return 'border-need-border bg-need-bg/75 text-need-foreground';
    case 'fulfilled':
      return 'border-border bg-muted text-muted-foreground';
    case 'expired':
      return 'border-destructive/30 bg-destructive/10 text-destructive';
  }
}

export function MyListingsTab() {
  const { t, i18n } = useTranslation(['profile', 'listings', 'common']);
  const { user } = useAuth();

  const [listings, setListings] = React.useState<Listing[]>([]);
  const [isLoading, setIsLoading] = React.useState(() =>
    Boolean(user && isSupabaseConfigured),
  );
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = React.useState(0);
  const [activeFilter, setActiveFilter] = React.useState<FilterKey>('all');

  const [busyListingId, setBusyListingId] = React.useState<string | null>(null);
  const [renewingId, setRenewingId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{
    variant: 'success' | 'destructive';
    message: string;
  } | null>(null);

  const [deleteTarget, setDeleteTarget] = React.useState<Listing | null>(null);
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [deleteError, setDeleteError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!user || !isSupabaseConfigured) {
      return;
    }

    let isMounted = true;

    const load = async () => {
      setIsLoading(true);
      setLoadError(null);
      const result = await fetchMyListings(user.id);
      if (!isMounted) {
        return;
      }
      setListings(result.listings);
      setLoadError(result.error);
      setIsLoading(false);
    };

    void load();

    return () => {
      isMounted = false;
    };
  }, [user, reloadNonce]);

  const counts = React.useMemo(() => {
    const map: Record<FilterKey, number> = {
      all: listings.length,
      active: 0,
      reserved: 0,
      fulfilled: 0,
      expired: 0,
    };

    for (const item of listings) {
      const effective = getEffectiveStatus(item);
      map[effective] += 1;
    }

    return map;
  }, [listings]);

  const filteredListings = React.useMemo(() => {
    if (activeFilter === 'all') {
      return listings;
    }
    return listings.filter((item) => getEffectiveStatus(item) === activeFilter);
  }, [listings, activeFilter]);

  const handleStatusChange = async (
    listing: Listing,
    nextStatus: ManageableStatus,
  ) => {
    if (!user || !isSupabaseConfigured) {
      return;
    }

    if (
      (isEffectivelyExpired(listing) || isExpiresAtInPast(listing)) &&
      (nextStatus === 'active' || nextStatus === 'reserved')
    ) {
      return;
    }

    setFeedback(null);
    setBusyListingId(listing.id);

    try {
      const { data, error } = await supabase
        .from('listings')
        .update({ status: nextStatus })
        .eq('id', listing.id)
        .eq('user_id', user.id)
        .select('*')
        .single();

      if (error || !data) {
        setFeedback({
          variant: 'destructive',
          message: t('profile:dashboard.myListings.feedback.statusError'),
        });
        return;
      }

      setListings((prev) =>
        prev.map((item) => (item.id === listing.id ? data : item)),
      );
      setFeedback({
        variant: 'success',
        message: t('profile:dashboard.myListings.feedback.statusUpdated', {
          status: t(`common:listings.statuses.${nextStatus}`),
        }),
      });
    } catch {
      setFeedback({
        variant: 'destructive',
        message: t('profile:dashboard.myListings.feedback.statusError'),
      });
    } finally {
      setBusyListingId(null);
    }
  };

  const handleRenew = async (listing: Listing) => {
    if (!user || !isSupabaseConfigured) {
      return;
    }

    setFeedback(null);
    setRenewingId(listing.id);
    setBusyListingId(listing.id);

    try {
      const { data, error } = await supabase.rpc('renew_listing', {
        target_listing_id: listing.id,
      });

      if (error || !data) {
        setFeedback({
          variant: 'destructive',
          message: t('profile:dashboard.myListings.feedback.renewError'),
        });
        return;
      }

      setListings((prev) =>
        prev.map((item) => (item.id === listing.id ? data : item)),
      );
      setFeedback({
        variant: 'success',
        message: t('profile:dashboard.myListings.feedback.renewSuccess'),
      });
    } catch {
      setFeedback({
        variant: 'destructive',
        message: t('profile:dashboard.myListings.feedback.renewError'),
      });
    } finally {
      setRenewingId(null);
      setBusyListingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !user || !isSupabaseConfigured) {
      return;
    }

    setDeleteError(null);
    setIsDeleting(true);

    try {
      const { error } = await supabase
        .from('listings')
        .delete()
        .eq('id', deleteTarget.id)
        .eq('user_id', user.id);

      if (error) {
        setDeleteError(t('listings:deleteDialog.error'));
        return;
      }

      if (deleteTarget.image_urls.length > 0) {
        await removeListingImagesFromStorage(deleteTarget.image_urls);
      }

      setListings((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
      setFeedback({
        variant: 'success',
        message: t('profile:dashboard.myListings.feedback.deleted'),
      });
    } catch {
      setDeleteError(t('listings:deleteDialog.error'));
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading && Boolean(user && isSupabaseConfigured)) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="flex flex-wrap gap-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-10 w-24 animate-pulse rounded-full bg-muted"
            />
          ))}
        </div>
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-32 animate-pulse rounded-xl border border-border bg-card"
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
            <AlertTitle>{t('profile:dashboard.myListings.error.title')}</AlertTitle>
            <AlertDescription>
              {t('profile:dashboard.myListings.error.description')}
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
            <span>{t('profile:dashboard.myListings.error.retry')}</span>
          </Button>
        </div>
      </Alert>
    );
  }

  return (
    <div className="space-y-5">
      {feedback && (
        <Alert
          variant={feedback.variant}
          role={feedback.variant === 'success' ? 'status' : 'alert'}
        >
          {feedback.variant === 'success' ? (
            <CheckCircle2 aria-hidden="true" />
          ) : (
            <AlertCircle aria-hidden="true" />
          )}
          <AlertDescription>{feedback.message}</AlertDescription>
        </Alert>
      )}

      {/* Filter Pills with Counts */}
      <div
        role="group"
        aria-label={t('profile:dashboard.myListings.filterLabel')}
        className="flex flex-wrap gap-2"
      >
        {FILTER_KEYS.map((key) => {
          const isSelected = activeFilter === key;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setActiveFilter(key)}
              className={cn(
                'inline-flex min-h-11 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors sm:min-h-9',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                isSelected
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card text-foreground hover:border-primary/40 hover:bg-accent/60',
              )}
            >
              <span>{t(`profile:dashboard.myListings.filters.${key}`)}</span>
              <span
                className={cn(
                  'inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-xs font-semibold leading-none',
                  isSelected
                    ? 'bg-primary-foreground/20 text-primary-foreground'
                    : 'bg-muted text-muted-foreground',
                )}
              >
                {counts[key]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Empty States */}
      {listings.length === 0 ? (
        <Card className="text-center">
          <CardHeader className="items-center gap-2.5">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Plus className="size-6" aria-hidden="true" />
            </span>
            <h3 className="text-lg font-semibold text-foreground">
              {t('profile:dashboard.myListings.emptyAll.title')}
            </h3>
            <CardDescription className="max-w-md">
              {t('profile:dashboard.myListings.emptyAll.description')}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <Button asChild size="lg">
              <Link to="/post">
                <Plus aria-hidden="true" />
                <span>{t('profile:dashboard.myListings.emptyAll.cta')}</span>
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : filteredListings.length === 0 ? (
        <Card className="text-center">
          <CardHeader className="items-center gap-2">
            <h3 className="text-base font-semibold text-foreground">
              {t('profile:dashboard.myListings.emptyFiltered.title')}
            </h3>
            <CardDescription className="max-w-md">
              {t('profile:dashboard.myListings.emptyFiltered.description')}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <Button
              type="button"
              variant="outline"
              onClick={() => setActiveFilter('all')}
            >
              {t('profile:dashboard.myListings.emptyFiltered.showAll')}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3.5">
          {filteredListings.map((listing) => {
            const isOffer = listing.type === 'offer';
            const isGoods = listing.kind === 'goods';
            const effectiveStatus = getEffectiveStatus(listing);
            const expired = isEffectivelyExpired(listing);
            const pastExpiration = isExpiresAtInPast(listing);
            const expiringSoon = isExpiringSoon(listing, 7);
            const showRenew = canRenewListing(listing);
            const coverUrl = listing.image_urls[0] ?? null;
            const isBusy = busyListingId === listing.id;
            const isThisRenewing = renewingId === listing.id;

            const regionLabel = listing.region
              ? t(`common:regions.${listing.region}`)
              : null;
            const locationText =
              listing.city && regionLabel
                ? `${listing.city}, ${regionLabel}`
                : regionLabel
                  ? regionLabel
                  : listing.is_remote
                    ? t('common:listings.onlineRemote')
                    : t('listings:card.locationNotSpecified');

            const expiresDate = formatCalendarDate(
              listing.expires_at,
              i18n.language,
            );

            return (
              <Card key={listing.id} className="overflow-hidden">
                <CardContent className="p-4 sm:p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                    {/* Thumbnail */}
                    <Link
                      to={`/listings/${listing.id}`}
                      className="block h-40 w-full shrink-0 overflow-hidden rounded-lg border border-border bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:size-24"
                    >
                      {coverUrl ? (
                        <img
                          src={coverUrl}
                          alt={listing.title}
                          loading="lazy"
                          className="size-full object-cover"
                        />
                      ) : (
                        <span
                          className={cn(
                            'flex size-full items-center justify-center',
                            isOffer
                              ? 'bg-offer-bg/65 text-offer-foreground'
                              : 'bg-need-bg/70 text-need-foreground',
                          )}
                        >
                          <ListingCategoryIcon
                            category={listing.category}
                            className="size-7"
                          />
                        </span>
                      )}
                    </Link>

                    {/* Content */}
                    <div className="min-w-0 flex-1 space-y-2.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={isOffer ? 'offer' : 'need'}>
                          {isOffer ? (
                            <Gift aria-hidden="true" />
                          ) : (
                            <HandHeart aria-hidden="true" />
                          )}
                          <span>{t(`common:listings.types.${listing.type}`)}</span>
                        </Badge>

                        <Badge variant="secondary">
                          {isGoods ? (
                            <Package aria-hidden="true" />
                          ) : (
                            <Wrench aria-hidden="true" />
                          )}
                          <span>{t(`common:listings.kinds.${listing.kind}`)}</span>
                        </Badge>

                        <Badge
                          variant="outline"
                          className={getStatusBadgeClasses(effectiveStatus)}
                        >
                          <Clock aria-hidden="true" />
                          <span>
                            {t(`common:listings.statuses.${effectiveStatus}`)}
                          </span>
                        </Badge>

                        {listing.is_remote && (
                          <Badge
                            variant="outline"
                            className="border-primary/30 text-primary"
                          >
                            <Globe aria-hidden="true" />
                            <span>{t('common:listings.onlineRemote')}</span>
                          </Badge>
                        )}
                      </div>

                      <h3 className="text-base font-semibold leading-snug text-foreground">
                        <Link
                          to={`/listings/${listing.id}`}
                          className="rounded-sm underline-offset-4 transition-colors hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {listing.title}
                        </Link>
                      </h3>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          {listing.is_remote && !regionLabel ? (
                            <Globe
                              className="size-3.5 text-primary"
                              aria-hidden="true"
                            />
                          ) : (
                            <MapPin className="size-3.5" aria-hidden="true" />
                          )}
                          <span>{locationText}</span>
                        </span>

                        {expiresDate && effectiveStatus !== 'fulfilled' && (
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 font-medium',
                              expired
                                ? 'text-destructive'
                                : expiringSoon
                                  ? 'text-need-foreground'
                                  : 'text-muted-foreground',
                            )}
                          >
                            <Clock className="size-3.5" aria-hidden="true" />
                            <span>
                              {expired
                                ? t('profile:dashboard.myListings.expiredOn', {
                                    date: expiresDate,
                                  })
                                : expiringSoon
                                  ? t(
                                      'profile:dashboard.myListings.expiringSoon',
                                      { date: expiresDate },
                                    )
                                  : t('profile:dashboard.myListings.expiresOn', {
                                      date: expiresDate,
                                    })}
                            </span>
                          </span>
                        )}
                      </div>

                      {/* Inline Quick Actions */}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {showRenew && (
                          <Button
                            type="button"
                            size="sm"
                            variant="default"
                            disabled={isBusy}
                            onClick={() => void handleRenew(listing)}
                            className="min-h-11 sm:min-h-9"
                          >
                            {isThisRenewing ? (
                              <Loader2
                                className="animate-spin"
                                aria-hidden="true"
                              />
                            ) : (
                              <RotateCcw aria-hidden="true" />
                            )}
                            <span>
                              {isThisRenewing
                                ? t('profile:dashboard.myListings.actions.renewing')
                                : t('profile:dashboard.myListings.actions.renew')}
                            </span>
                          </Button>
                        )}

                        <Button
                          asChild
                          size="sm"
                          variant="outline"
                          className="min-h-11 sm:min-h-9"
                        >
                          <Link to={`/listings/${listing.id}/edit`}>
                            <Pencil aria-hidden="true" />
                            <span>
                              {t('profile:dashboard.myListings.actions.edit')}
                            </span>
                          </Link>
                        </Button>

                        {!expired && !pastExpiration && effectiveStatus !== 'active' && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={isBusy}
                            onClick={() =>
                              void handleStatusChange(listing, 'active')
                            }
                            className="min-h-11 sm:min-h-9"
                          >
                            {t('profile:dashboard.myListings.actions.markActive')}
                          </Button>
                        )}

                        {!expired && !pastExpiration && effectiveStatus !== 'reserved' && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={isBusy}
                            onClick={() =>
                              void handleStatusChange(listing, 'reserved')
                            }
                            className="min-h-11 sm:min-h-9"
                          >
                            {t('profile:dashboard.myListings.actions.markReserved')}
                          </Button>
                        )}

                        {!expired && effectiveStatus !== 'fulfilled' && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={isBusy}
                            onClick={() =>
                              void handleStatusChange(listing, 'fulfilled')
                            }
                            className="min-h-11 sm:min-h-9"
                          >
                            {t('profile:dashboard.myListings.actions.markFulfilled')}
                          </Button>
                        )}

                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={isBusy}
                          onClick={() => {
                            setDeleteError(null);
                            setDeleteTarget(listing);
                          }}
                          className="min-h-11 text-destructive hover:bg-destructive/10 hover:text-destructive sm:min-h-9"
                        >
                          <Trash2 aria-hidden="true" />
                          <span>
                            {t('profile:dashboard.myListings.actions.delete')}
                          </span>
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <DeleteListingDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!isDeleting) {
            setDeleteTarget(null);
          }
        }}
        onConfirm={() => void handleConfirmDelete()}
        listingTitle={deleteTarget?.title ?? ''}
        isDeleting={isDeleting}
        error={deleteError}
      />
    </div>
  );
}
