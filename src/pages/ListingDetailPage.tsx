import * as React from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Flag,
  Gift,
  Globe,
  HandHeart,
  Hash,
  HeartHandshake,
  Info,
  Loader2,
  Lock,
  LogIn,
  Mail,
  MapPin,
  MessageSquare,
  Package,
  Pencil,
  Phone,
  RefreshCw,
  RotateCcw,
  Tag,
  Trash2,
  User,
  Wrench,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ViberIcon, WhatsAppIcon } from '@/components/icons/SocialContactIcons';
import { DeleteListingDialog } from '@/components/listings/DeleteListingDialog';
import { ListingCategoryIcon } from '@/components/listings/ListingCategoryIcon';
import { ListingPhotoGallery } from '@/components/listings/ListingPhotoGallery';
import { ReportListingDialog } from '@/components/listings/ReportListingDialog';
import { SaveListingButton } from '@/components/listings/SaveListingButton';
import { SafetyTipsTrigger } from '@/components/safety/SafetyTipsDialog';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from '@/components/ui/card';
import { ProfileAvatar } from '@/components/ui/profile-avatar';
import { useAuth } from '@/hooks/useAuth';
import {
  getListingStatusBadgeClasses,
  UNVERIFIED_ORG_BADGE_CLASSES,
  VERIFIED_ORG_BADGE_CLASSES,
} from '@/lib/badge-styles';
import {
  buildDirectContactLinks,
  type DirectContactChannel,
} from '@/lib/contact-links';
import { formatRelativeTime } from '@/lib/format-relative-time';
import {
  canRenewListing,
  fetchListingDetail,
  getEffectiveStatus,
  getSafeExternalUrl,
  isEffectivelyExpired,
  isExpiresAtInPast,
  type ListingDetail,
} from '@/lib/listing-detail';
import { removeListingImagesFromStorage } from '@/lib/listing-storage';
import { hasUserReportedListing } from '@/lib/listing-reports';
import {
  fetchProfileContacts,
  findExistingConversation,
  isListingOpenForMessaging,
} from '@/lib/messages';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';
import type { ProfileContacts } from '@/types/database';

interface ListingDetailLocationState {
  listingUpdated?: boolean;
}

type ManageableStatus = 'active' | 'reserved' | 'fulfilled';

const MANAGEABLE_STATUSES: ReadonlyArray<ManageableStatus> = [
  'active',
  'reserved',
  'fulfilled',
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

function getContactChannelIcon(channel: DirectContactChannel) {
  switch (channel) {
    case 'phone':
      return <Phone className="size-4 shrink-0" aria-hidden="true" />;
    case 'whatsapp':
      return <WhatsAppIcon className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />;
    case 'viber':
      return <ViberIcon className="size-4 shrink-0 text-purple-600 dark:text-purple-400" />;
    case 'email':
      return <Mail className="size-4 shrink-0" aria-hidden="true" />;
  }
}

function ListingDetailSkeleton() {
  return (
    <div
      className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8"
      aria-busy="true"
    >
      <div className="mb-6 h-5 w-48 animate-pulse rounded-[4px] bg-secondary" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8">
        <div className="space-y-6">
          <div className="aspect-[4/3] w-full animate-pulse rounded-[6px] border border-border bg-secondary" />
          <div className="space-y-3">
            <div className="flex gap-2">
              <div className="h-6 w-20 animate-pulse rounded-[4px] bg-secondary" />
              <div className="h-6 w-20 animate-pulse rounded-[4px] bg-secondary" />
              <div className="h-6 w-20 animate-pulse rounded-[4px] bg-secondary" />
            </div>
            <div className="h-9 w-3/4 animate-pulse rounded-[4px] bg-secondary" />
            <div className="h-4 w-1/2 animate-pulse rounded-[4px] bg-secondary" />
          </div>
          <div className="space-y-2 border-t border-border pt-5">
            <div className="h-4 w-full animate-pulse rounded-[4px] bg-secondary" />
            <div className="h-4 w-5/6 animate-pulse rounded-[4px] bg-secondary" />
            <div className="h-4 w-2/3 animate-pulse rounded-[4px] bg-secondary" />
          </div>
        </div>
        <div className="space-y-5">
          <div className="h-48 animate-pulse rounded-[6px] border border-border bg-card" />
          <div className="h-52 animate-pulse rounded-[6px] border border-border bg-secondary" />
        </div>
      </div>
    </div>
  );
}

export function ListingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { t, i18n } = useTranslation(['listings', 'common']);
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const locationState = (location.state as ListingDetailLocationState | null) ?? null;

  const [listing, setListing] = React.useState<ListingDetail | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [notFound, setNotFound] = React.useState(false);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = React.useState(0);

  // Owner management state
  const [updatingStatus, setUpdatingStatus] = React.useState<ManageableStatus | null>(
    null,
  );
  const [isRenewing, setIsRenewing] = React.useState(false);
  const [ownerFeedback, setOwnerFeedback] = React.useState<{
    variant: 'success' | 'destructive';
    key: string;
    statusValue?: ManageableStatus;
  } | null>(null);

  // Delete dialog state
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [deleteErrorKey, setDeleteErrorKey] = React.useState<string | null>(null);

  // Logged-in non-owner communication & report state
  const [connectState, setConnectState] = React.useState<{
    key: string | null;
    contacts: ProfileContacts | null;
    conversationId: string | null;
    hasReported: boolean;
  }>({
    key: null,
    contacts: null,
    conversationId: null,
    hasReported: false,
  });
  const [reportDialogListingId, setReportDialogListingId] = React.useState<
    string | null
  >(null);
  const [reportFeedback, setReportFeedback] = React.useState<{
    key: string;
    variant: 'success' | 'info';
    messageKey: string;
  } | null>(null);

  React.useEffect(() => {
    let isMounted = true;

    const loadListing = async () => {
      setIsLoading(true);
      setLoadError(null);
      setNotFound(false);

      const result = await fetchListingDetail(id);
      if (!isMounted) {
        return;
      }

      setListing(result.listing);
      setNotFound(result.notFound);
      setLoadError(result.error);
      setIsLoading(false);
    };

    void loadListing();

    return () => {
      isMounted = false;
    };
  }, [id, reloadNonce]);

  const connectTargetKey =
    user && listing && user.id !== listing.user_id && isSupabaseConfigured
      ? `${listing.id}:${user.id}`
      : null;

  React.useEffect(() => {
    if (!connectTargetKey || !user || !listing) {
      return;
    }

    let isMounted = true;

    const loadConnectInfo = async () => {
      const [contactsResult, conversationResult, hasReportedResult] =
        await Promise.all([
          fetchProfileContacts(listing.user_id),
          findExistingConversation(listing.id, user.id),
          hasUserReportedListing(listing.id, user.id),
        ]);

      if (!isMounted) {
        return;
      }

      setConnectState({
        key: connectTargetKey,
        contacts: contactsResult,
        conversationId: conversationResult.conversationId,
        hasReported: hasReportedResult,
      });
    };

    void loadConnectInfo();

    return () => {
      isMounted = false;
    };
  }, [connectTargetKey, user, listing]);

  const handleRetry = () => {
    setReloadNonce((prev) => prev + 1);
  };

  const handleStatusChange = async (nextStatus: ManageableStatus) => {
    if (!listing || !user || !isSupabaseConfigured) {
      return;
    }

    if (
      (isEffectivelyExpired(listing) || isExpiresAtInPast(listing)) &&
      (nextStatus === 'active' || nextStatus === 'reserved')
    ) {
      return;
    }

    setOwnerFeedback(null);
    setUpdatingStatus(nextStatus);

    try {
      const { data, error } = await supabase
        .from('listings')
        .update({ status: nextStatus })
        .eq('id', listing.id)
        .eq('user_id', user.id)
        .select('*')
        .single();

      if (error || !data) {
        setOwnerFeedback({
          variant: 'destructive',
          key: 'listings:detail.owner.statusError',
        });
        return;
      }

      setListing((prev) =>
        prev
          ? {
              ...prev,
              ...data,
            }
          : prev,
      );
      setOwnerFeedback({
        variant: 'success',
        key: 'listings:detail.owner.statusUpdated',
        statusValue: nextStatus,
      });
    } catch {
      setOwnerFeedback({
        variant: 'destructive',
        key: 'listings:detail.owner.statusError',
      });
    } finally {
      setUpdatingStatus(null);
    }
  };

  const handleRenew = async () => {
    if (!listing || !user || !isSupabaseConfigured) {
      return;
    }

    setOwnerFeedback(null);
    setIsRenewing(true);

    try {
      const { data, error } = await supabase.rpc('renew_listing', {
        target_listing_id: listing.id,
      });

      if (error || !data) {
        setOwnerFeedback({
          variant: 'destructive',
          key: 'listings:detail.owner.renewError',
        });
        return;
      }

      setListing((prev) =>
        prev
          ? {
              ...prev,
              ...data,
            }
          : prev,
      );
      setOwnerFeedback({
        variant: 'success',
        key: 'listings:detail.owner.renewSuccess',
      });
    } catch {
      setOwnerFeedback({
        variant: 'destructive',
        key: 'listings:detail.owner.renewError',
      });
    } finally {
      setIsRenewing(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!listing || !user || !isSupabaseConfigured) {
      return;
    }

    setDeleteErrorKey(null);
    setIsDeleting(true);

    try {
      const { error } = await supabase
        .from('listings')
        .delete()
        .eq('id', listing.id)
        .eq('user_id', user.id);

      if (error) {
        setDeleteErrorKey('listings:deleteDialog.error');
        return;
      }

      // Clean up all listing photos from Storage after DB deletion succeeds
      if (listing.image_urls.length > 0) {
        await removeListingImagesFromStorage(listing.image_urls);
      }

      navigate('/browse', {
        replace: true,
        state: { listingDeleted: true },
      });
    } catch {
      setDeleteErrorKey('listings:deleteDialog.error');
    } finally {
      setIsDeleting(false);
    }
  };

  // Unconfigured Supabase state
  if (!isSupabaseConfigured) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
        <Link
          to="/browse"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>{t('listings:detail.backToBrowse')}</span>
        </Link>

        <Alert variant="info">
          <Info aria-hidden="true" />
          <div>
            <AlertTitle>{t('listings:detail.notConfigured.title')}</AlertTitle>
            <AlertDescription>
              {t('listings:detail.notConfigured.description')}
            </AlertDescription>
          </div>
        </Alert>
      </div>
    );
  }

  // Loading state
  if (isLoading) {
    return <ListingDetailSkeleton />;
  }

  // Not found state
  if (notFound || (!loadError && !listing)) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6 sm:py-16">
        <Card className="text-center">
          <CardHeader className="items-center gap-3">
            <span className="flex size-14 items-center justify-center rounded-[4px] border border-border bg-secondary text-muted-foreground">
              <Info className="size-7" aria-hidden="true" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {t('listings:detail.notFound.title')}
            </h1>
            <CardDescription className="max-w-md text-sm sm:text-base">
              {t('listings:detail.notFound.description')}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <Button asChild size="lg">
              <Link to="/browse">
                <ArrowLeft aria-hidden="true" />
                <span>{t('listings:detail.backToBrowse')}</span>
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Error state
  if (loadError || !listing) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
        <Link
          to="/browse"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>{t('listings:detail.backToBrowse')}</span>
        </Link>

        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <AlertTitle>{t('listings:detail.error.title')}</AlertTitle>
              <AlertDescription>
                {t('listings:detail.error.description')}
              </AlertDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRetry}
              className="min-h-11 shrink-0 self-start sm:min-h-9 sm:self-center"
            >
              <RefreshCw aria-hidden="true" />
              <span>{t('listings:detail.error.retry')}</span>
            </Button>
          </div>
        </Alert>
      </div>
    );
  }

  const isOffer = listing.type === 'offer';
  const isGoods = listing.kind === 'goods';
  const effectiveStatus = getEffectiveStatus(listing);
  const expired = isEffectivelyExpired(listing);
  const pastExpiration = isExpiresAtInPast(listing);
  const requiresRenewalToReactivate = expired || pastExpiration;
  const showRenewButton = canRenewListing(listing);
  const isOwner = Boolean(user && user.id === listing.user_id);
  const isLoadingConnectInfo =
    Boolean(connectTargetKey) && connectState.key !== connectTargetKey;
  const posterContacts =
    connectTargetKey && connectState.key === connectTargetKey
      ? connectState.contacts
      : null;
  const existingConversationId =
    connectTargetKey && connectState.key === connectTargetKey
      ? connectState.conversationId
      : null;
  const hasReportedListing =
    Boolean(connectTargetKey) &&
    connectState.key === connectTargetKey &&
    connectState.hasReported;
  const reportDialogOpen = reportDialogListingId === listing.id;
  const activeReportFeedback =
    reportFeedback && connectTargetKey && reportFeedback.key === connectTargetKey
      ? reportFeedback
      : null;
  const listingOpenForMessaging = isListingOpenForMessaging(listing);
  const directContactLinks =
    user && !isOwner ? buildDirectContactLinks(listing, posterContacts) : [];

  const categoryLabel = t(`listings:categories.${listing.category}`);
  const conditionLabel = listing.condition
    ? t(`listings:conditions.${listing.condition}`)
    : null;
  const quantityValue = listing.is_unlimited
    ? t('listings:quantity.unlimited')
    : listing.quantity !== null
      ? String(listing.quantity)
      : null;

  const regionLabel = listing.region ? t(`common:regions.${listing.region}`) : null;
  const locationText =
    listing.city && regionLabel
      ? `${listing.city}, ${regionLabel}`
      : regionLabel
        ? regionLabel
        : listing.is_remote
          ? t('common:listings.onlineRemote')
          : t('listings:card.locationNotSpecified');

  const relativeTime = formatRelativeTime(listing.created_at, i18n.language, t);
  const expiresDateFormatted = formatCalendarDate(listing.expires_at, i18n.language);

  const poster = listing.profiles;
  const posterName = poster?.display_name || t('listings:card.communityMember');
  const isOrganization = poster?.account_type === 'organization';
  const isVerifiedOrg = isOrganization && Boolean(poster?.is_verified);
  const memberSinceYear = poster?.created_at
    ? new Date(poster.created_at).getFullYear()
    : null;
  const safeWebsiteUrl = getSafeExternalUrl(poster?.website_url);

  const isOwnerBusy = updatingStatus !== null || isRenewing || isDeleting;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Clean Editorial Breadcrumb / Back to Board */}
      <div className="mb-6 space-y-4">
        <nav
          aria-label={t('listings:detail.backToBrowse')}
          className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3.5"
        >
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Link
              to="/browse"
              className="inline-flex min-h-9 items-center gap-1.5 font-semibold text-foreground underline decoration-border underline-offset-4 transition-colors duration-150 ease-out hover:text-primary hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              <span>{t('listings:detail.backToBrowse')}</span>
            </Link>
            <span className="text-muted-foreground" aria-hidden="true">/</span>
            <span className="text-xs text-muted-foreground sm:text-sm">
              {categoryLabel}
              {regionLabel ? ` · ${regionLabel}` : ''}
            </span>
          </div>
        </nav>

        {locationState?.listingUpdated && (
          <Alert variant="success">
            <CheckCircle2 aria-hidden="true" />
            <AlertDescription>{t('listings:detail.updatedBanner')}</AlertDescription>
          </Alert>
        )}
      </div>

      {/* Responsive 2-column editorial layout (lg: 1fr + 360px sticky right sidebar) */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        {/* Left column: Photo Gallery, Badges, Title, Meta, Description, Utility Row */}
        <article className="min-w-0 space-y-6">
          <ListingPhotoGallery
            images={listing.image_urls}
            title={listing.title}
            type={listing.type}
            category={listing.category}
          />

          {/* Semantic Badges Row + Newsreader Title + Location/Time */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant={isOffer ? 'offer' : 'need'}
                className="uppercase tracking-[0.04em]"
              >
                {isOffer ? (
                  <Gift aria-hidden="true" />
                ) : (
                  <HandHeart aria-hidden="true" />
                )}
                <span>{t(`common:listings.types.${listing.type}`)}</span>
              </Badge>

              <Badge
                variant="outline"
                className={getListingStatusBadgeClasses(effectiveStatus)}
              >
                <Clock aria-hidden="true" />
                <span>{t(`common:listings.statuses.${effectiveStatus}`)}</span>
              </Badge>

              <Badge variant="secondary">
                {isGoods ? (
                  <Package aria-hidden="true" />
                ) : (
                  <Wrench aria-hidden="true" />
                )}
                <span>{t(`common:listings.kinds.${listing.kind}`)}</span>
              </Badge>

              {conditionLabel && (
                <Badge variant="outline" className="text-muted-foreground">
                  <Tag aria-hidden="true" />
                  <span>{conditionLabel}</span>
                </Badge>
              )}

              {quantityValue && (
                <Badge variant="outline" className="text-muted-foreground">
                  <Hash aria-hidden="true" />
                  <span>
                    {listing.is_unlimited
                      ? quantityValue
                      : t('listings:quantity.fullCount', { count: listing.quantity ?? 1 })}
                  </span>
                </Badge>
              )}

              {listing.is_remote && (
                <Badge variant="outline" className="text-muted-foreground">
                  <Globe aria-hidden="true" />
                  <span>{t('common:listings.onlineRemote')}</span>
                </Badge>
              )}
            </div>

            <h1 className="min-w-0 font-heading text-2xl font-semibold leading-[1.2] tracking-[-0.02em] text-foreground sm:text-[34px]">
              {listing.title}
            </h1>

            {/* Compact Editorial Location, Posted & Expiry Meta Line */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                {listing.is_remote && !regionLabel ? (
                  <Globe className="size-4 text-primary" aria-hidden="true" />
                ) : (
                  <MapPin className="size-4 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {locationText}
                  {listing.is_remote && regionLabel && (
                    <span className="ml-1 text-primary">
                      ({t('common:listings.onlineRemote')})
                    </span>
                  )}
                </span>
              </span>

              <span className="inline-flex items-center gap-1.5">
                <ListingCategoryIcon category={listing.category} className="size-4 shrink-0" />
                <span>{categoryLabel}</span>
              </span>

              {relativeTime && (
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Calendar className="size-4 shrink-0" aria-hidden="true" />
                  <time dateTime={listing.created_at}>{relativeTime}</time>
                  {expiresDateFormatted && (
                    <span className="text-xs">
                      ·{' '}
                      {expired
                        ? t('listings:detail.meta.expiredOn', {
                            date: expiresDateFormatted,
                          })
                        : t('listings:detail.meta.expiresOn', {
                            date: expiresDateFormatted,
                          })}
                    </span>
                  )}
                </span>
              )}
            </div>
          </div>

          {/* Hairline Divider + Description */}
          <div className="space-y-3 border-t border-border pt-6">
            <h2 className="font-heading text-xl font-semibold tracking-tight text-foreground">
              {t('listings:detail.descriptionHeading')}
            </h2>
            {listing.description ? (
              <p className="max-w-prose whitespace-pre-line text-sm leading-relaxed text-foreground/90 sm:text-base">
                {listing.description}
              </p>
            ) : (
              <p className="text-sm italic text-muted-foreground">
                {t('listings:detail.noDescription')}
              </p>
            )}
          </div>

          {/* Calm 100% Free Reminder */}
          <Alert variant="success">
            <HeartHandshake aria-hidden="true" />
            <div>
              <AlertTitle>{t('listings:detail.freeReminder.title')}</AlertTitle>
              <AlertDescription>
                {t('listings:detail.freeReminder.description')}
              </AlertDescription>
            </div>
          </Alert>

          {/* Hairline Bottom Utility Row: Save listing · Safety Tips · Report listing */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
            <div className="flex flex-wrap items-center gap-2">
              {!isOwner && (
                <SaveListingButton listing={listing} variant="button" />
              )}
              <SafetyTipsTrigger
                variant="button"
                buttonVariant="outline"
                size="sm"
                className="text-foreground"
              />
            </div>

            {!isOwner &&
              (!user ? (
                <Button
                  asChild
                  variant="ghost"
                  size="sm"
                  className="min-h-11 text-muted-foreground hover:text-destructive sm:min-h-9"
                >
                  <Link to="/login" state={{ from: location }}>
                    <Flag aria-hidden="true" />
                    <span>{t('listings:report.triggerButton')}</span>
                  </Link>
                </Button>
              ) : hasReportedListing ? (
                <span className="inline-flex min-h-11 items-center gap-1.5 px-2.5 text-xs font-medium text-muted-foreground sm:min-h-9">
                  <CheckCircle2
                    className="size-3.5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span>{t('listings:report.alreadyReportedStatus')}</span>
                </span>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isLoadingConnectInfo}
                  onClick={() => setReportDialogListingId(listing.id)}
                  className="min-h-11 text-muted-foreground hover:text-destructive sm:min-h-9"
                >
                  <Flag aria-hidden="true" />
                  <span>{t('listings:report.triggerButton')}</span>
                </Button>
              ))}
          </div>

          {/* Report feedback alert (right after submitting a report) */}
          {activeReportFeedback && (
            <Alert variant={activeReportFeedback.variant}>
              {activeReportFeedback.variant === 'success' ? (
                <CheckCircle2 aria-hidden="true" />
              ) : (
                <Info aria-hidden="true" />
              )}
              <AlertDescription>{t(activeReportFeedback.messageKey)}</AlertDescription>
            </Alert>
          )}
        </article>

        {/* Right column (sticky on desktop): Alabaster Poster Card + Warm Stone Connect / Owner Card */}
        <aside className="space-y-5 lg:sticky lg:top-24">
          {/* Crisp Alabaster Poster Card */}
          <section className="flex flex-col gap-4 rounded-[6px] border border-border bg-card p-5">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-[0.05em] text-muted-foreground">
              {t('listings:detail.poster.heading')}
            </h2>

            <div className="flex items-start gap-3">
              <Link
                to={`/profiles/${listing.user_id}`}
                aria-label={`${posterName} — ${t('listings:detail.poster.viewProfile')}`}
                className="shrink-0 rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
              >
                <ProfileAvatar
                  src={poster?.avatar_url}
                  alt={posterName}
                  isOrganization={isOrganization}
                  className="size-12 rounded-[4px] border border-border transition-opacity hover:opacity-90"
                  iconClassName="size-5"
                />
              </Link>

              <div className="min-w-0 flex-1 space-y-1">
                <p className="truncate font-heading text-lg font-semibold text-foreground">
                  <Link
                    to={`/profiles/${listing.user_id}`}
                    className="rounded-[2px] underline-offset-4 transition-colors duration-150 ease-out hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {posterName}
                  </Link>
                </p>

                {isOrganization ? (
                  isVerifiedOrg ? (
                    <Badge
                      variant="outline"
                      className={cn('px-2 py-0.5', VERIFIED_ORG_BADGE_CLASSES)}
                    >
                      <BadgeCheck className="text-primary" aria-hidden="true" />
                      <span>{t('common:listings.verifiedOrg')}</span>
                    </Badge>
                  ) : (
                    <Badge
                      variant="outline"
                      className={cn('px-2 py-0.5', UNVERIFIED_ORG_BADGE_CLASSES)}
                    >
                      <Info aria-hidden="true" />
                      <span>{t('common:listings.unverifiedOrg')}</span>
                    </Badge>
                  )
                ) : (
                  <Badge variant="secondary" className="px-2 py-0.5">
                    <User aria-hidden="true" />
                    <span>{t('common:listings.accountTypes.individual')}</span>
                  </Badge>
                )}

                {memberSinceYear && !Number.isNaN(memberSinceYear) && (
                  <p className="text-xs text-muted-foreground">
                    {t('listings:detail.poster.memberSince', {
                      year: memberSinceYear,
                    })}
                  </p>
                )}
              </div>
            </div>

            {isOrganization && !isVerifiedOrg && (
              <p className="rounded-[4px] border border-border bg-secondary p-2.5 text-xs leading-relaxed text-muted-foreground">
                {t('listings:detail.poster.unverifiedNotice')}
              </p>
            )}

            {poster?.bio && (
              <p className="whitespace-pre-line text-xs leading-relaxed text-muted-foreground">
                {poster.bio}
              </p>
            )}

            {/* Optional organization metadata */}
            {(poster?.org_type || poster?.address || safeWebsiteUrl) && (
              <dl className="space-y-2 border-t border-border pt-3 text-xs">
                {poster?.org_type && (
                  <div className="flex items-start justify-between gap-2">
                    <dt className="text-muted-foreground">
                      {t('listings:detail.poster.orgType')}
                    </dt>
                    <dd className="text-right font-medium text-foreground">
                      {t(`common:orgTypes.${poster.org_type}`)}
                    </dd>
                  </div>
                )}

                {poster?.address && (
                  <div className="flex items-start justify-between gap-2">
                    <dt className="shrink-0 text-muted-foreground">
                      {t('listings:detail.poster.address')}
                    </dt>
                    <dd className="text-right font-medium text-foreground">
                      {poster.address}
                    </dd>
                  </div>
                )}

                {safeWebsiteUrl && (
                  <div className="flex items-center justify-between gap-2">
                    <dt className="shrink-0 text-muted-foreground">
                      {t('listings:detail.poster.website')}
                    </dt>
                    <dd className="min-w-0 truncate">
                      <a
                        href={safeWebsiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-9 items-center gap-1 font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0"
                      >
                        <span className="truncate">
                          {safeWebsiteUrl.replace(/^https?:\/\//i, '')}
                        </span>
                        <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
                      </a>
                    </dd>
                  </div>
                )}
              </dl>
            )}

            <div className="border-t border-border pt-3">
              <Link
                to={`/profiles/${listing.user_id}`}
                className="inline-flex items-center gap-1 text-sm font-semibold text-foreground underline decoration-primary underline-offset-4 transition-colors duration-150 ease-out hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span>{t('listings:detail.poster.viewProfile')} →</span>
              </Link>
            </div>
          </section>

          {/* Owner Management Card (ONLY for listing owner) */}
          {isOwner ? (
            <section className="flex flex-col gap-4 rounded-[6px] border border-border bg-secondary p-5">
              <div className="space-y-1">
                <h2 className="font-heading text-xl font-semibold tracking-tight text-foreground">
                  {t('listings:detail.owner.heading')}
                </h2>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {t('listings:detail.owner.subtitle')}
                </p>
              </div>

              {ownerFeedback && (
                <Alert variant={ownerFeedback.variant}>
                  {ownerFeedback.variant === 'success' ? (
                    <CheckCircle2 aria-hidden="true" />
                  ) : (
                    <AlertCircle aria-hidden="true" />
                  )}
                  <AlertDescription>
                    {ownerFeedback.statusValue
                      ? t(ownerFeedback.key, {
                          status: t(`common:listings.statuses.${ownerFeedback.statusValue}`),
                        })
                      : t(ownerFeedback.key)}
                  </AlertDescription>
                </Alert>
              )}

              {/* Quick Status Controls */}
              <div className="space-y-2">
                <p className="text-xs font-semibold tracking-[0.03em] text-muted-foreground">
                  {t('listings:detail.owner.statusLabel')}
                </p>
                <div
                  className="grid grid-cols-3 gap-1.5"
                  role="group"
                  aria-label={t('listings:detail.owner.statusLabel')}
                >
                  {MANAGEABLE_STATUSES.map((statusOption) => {
                    const isCurrent = effectiveStatus === statusOption;
                    const isThisUpdating = updatingStatus === statusOption;
                    const isBlockedByExpiration =
                      requiresRenewalToReactivate &&
                      (statusOption === 'active' || statusOption === 'reserved');

                    return (
                      <Button
                        key={statusOption}
                        type="button"
                        variant={isCurrent ? 'default' : 'outline'}
                        size="sm"
                        disabled={isCurrent || isOwnerBusy || isBlockedByExpiration}
                        aria-pressed={isCurrent}
                        onClick={() => void handleStatusChange(statusOption)}
                        className={cn(
                          'min-h-10 px-2 text-xs',
                          isCurrent && 'opacity-100',
                        )}
                      >
                        {isThisUpdating && (
                          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                        )}
                        <span className="truncate">
                          {t(`common:listings.statuses.${statusOption}`)}
                        </span>
                      </Button>
                    );
                  })}
                </div>
              </div>

              {/* One-click Renew (+30 days) when expired or expiring within 7 days */}
              {showRenewButton && (
                <div className="space-y-2 rounded-[4px] border border-need-border bg-need-bg p-3">
                  <p className="text-xs leading-relaxed text-need-foreground">
                    {requiresRenewalToReactivate
                      ? t('listings:detail.owner.expiredHint')
                      : t('listings:detail.owner.expiringSoonHint')}
                  </p>
                  <Button
                    type="button"
                    variant="default"
                    onClick={() => void handleRenew()}
                    disabled={isOwnerBusy}
                    className="w-full"
                  >
                    {isRenewing ? (
                      <Loader2 className="animate-spin" aria-hidden="true" />
                    ) : (
                      <RotateCcw aria-hidden="true" />
                    )}
                    <span>
                      {isRenewing
                        ? t('listings:detail.owner.renewing')
                        : t('listings:detail.owner.renewButton')}
                    </span>
                  </Button>
                </div>
              )}

              {/* Edit, Messages & Delete Actions */}
              <div className="flex flex-col gap-2 border-t border-border pt-3">
                <Button asChild variant="outline" className="w-full">
                  <Link to={`/listings/${listing.id}/edit`}>
                    <Pencil aria-hidden="true" />
                    <span>{t('listings:detail.owner.editButton')}</span>
                  </Link>
                </Button>

                <Button asChild variant="outline" className="w-full">
                  <Link to="/messages">
                    <MessageSquare aria-hidden="true" />
                    <span>{t('listings:detail.owner.viewMessages')}</span>
                  </Link>
                </Button>

                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => {
                    setDeleteErrorKey(null);
                    setDeleteDialogOpen(true);
                  }}
                  disabled={isOwnerBusy}
                  className="w-full"
                >
                  <Trash2 aria-hidden="true" />
                  <span>{t('listings:detail.owner.deleteButton')}</span>
                </Button>
              </div>
            </section>
          ) : !user ? (
            /* Guest Privacy-First Warm Stone Connect Card */
            <section className="flex flex-col gap-4 rounded-[6px] border border-border bg-secondary p-5">
              <div className="space-y-1">
                <h2 className="font-heading text-xl font-semibold tracking-tight text-foreground">
                  {t('listings:detail.contact.memberTitle')}
                </h2>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {t('listings:detail.contact.guestDescription')}
                </p>
              </div>

              <Button asChild size="lg" className="w-full">
                <Link to="/login" state={{ from: location }}>
                  <LogIn aria-hidden="true" />
                  <span>{t('listings:detail.contact.signInCta')}</span>
                </Link>
              </Button>

              <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                <span>{t('listings:detail.contact.directContactsHeading')}</span>
                <span className="inline-flex items-center gap-1 font-semibold">
                  <Lock className="size-3.5" aria-hidden="true" />
                  <span>{t('listings:detail.contact.signInToView')}</span>
                </span>
              </div>

              <p className="text-center text-xs text-muted-foreground">
                {t('listings:detail.contact.noAccountPrompt')}{' '}
                <Link
                  to="/signup"
                  className="font-semibold text-foreground underline decoration-primary underline-offset-4 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {t('listings:detail.contact.createAccountLink')}
                </Link>
              </p>
            </section>
          ) : (
            /* Logged-in Non-Owner Warm Stone Connect Card */
            <section className="flex flex-col gap-4 rounded-[6px] border border-border bg-secondary p-5">
              <div className="space-y-1">
                <h2 className="font-heading text-xl font-semibold tracking-tight text-foreground">
                  {t('listings:detail.contact.memberTitle')}
                </h2>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {t('listings:detail.contact.memberDescription')}
                </p>
              </div>

              {isLoadingConnectInfo ? (
                <div
                  className="flex min-h-11 items-center justify-center gap-2 rounded-[4px] border border-border bg-card px-4 py-2.5 text-sm text-muted-foreground"
                  aria-busy="true"
                >
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  <span>{t('listings:detail.contact.checkingStatus')}</span>
                </div>
              ) : existingConversationId ? (
                <Button asChild size="lg" className="min-h-11 w-full">
                  <Link to={`/messages/${existingConversationId}`}>
                    <MessageSquare aria-hidden="true" />
                    <span>{t('listings:detail.contact.openConversationCta')}</span>
                  </Link>
                </Button>
              ) : listingOpenForMessaging ? (
                <Button asChild size="lg" className="min-h-11 w-full">
                  <Link to={`/messages/new?listing=${listing.id}`}>
                    <MessageSquare aria-hidden="true" />
                    <span>{t('listings:detail.contact.messagePosterCta')}</span>
                  </Link>
                </Button>
              ) : (
                <Alert variant="info">
                  <Info aria-hidden="true" />
                  <AlertDescription>
                    {t('listings:detail.contact.closedNotice')}
                  </AlertDescription>
                </Alert>
              )}

              {directContactLinks.length > 0 && (
                <div className="space-y-2.5 border-t border-border pt-3.5">
                  <p className="text-xs font-semibold tracking-[0.03em] text-muted-foreground">
                    {t('listings:detail.contact.directContactsHeading')}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {directContactLinks.map((contact) => (
                      <Button
                        key={contact.channel}
                        asChild
                        variant="outline"
                        className="min-h-10 w-full justify-center gap-1.5 px-2.5 text-xs"
                        title={contact.displayValue}
                      >
                        <a
                          href={contact.href}
                          target={contact.isExternalHttp ? '_blank' : undefined}
                          rel={
                            contact.isExternalHttp
                              ? 'noopener noreferrer'
                              : undefined
                          }
                        >
                          {getContactChannelIcon(contact.channel)}
                          <span className="truncate font-semibold">
                            {t(
                              `listings:detail.contact.channels.${contact.channel}`,
                            )}
                          </span>
                        </a>
                      </Button>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}
        </aside>
      </div>

      {/* Delete Confirmation Modal */}
      <DeleteListingDialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={() => void handleConfirmDelete()}
        listingTitle={listing.title}
        isDeleting={isDeleting}
        error={deleteErrorKey ? t(deleteErrorKey) : null}
      />

      {/* Report Listing Modal */}
      {user && !isOwner && (
        <ReportListingDialog
          open={reportDialogOpen}
          onClose={() => setReportDialogListingId(null)}
          onReported={(options) => {
            if (connectTargetKey) {
              setConnectState((prev) => ({
                ...prev,
                key: connectTargetKey,
                hasReported: true,
              }));
              setReportFeedback({
                key: connectTargetKey,
                variant: options?.alreadyReported ? 'info' : 'success',
                messageKey: options?.alreadyReported
                  ? 'listings:report.duplicateFeedback'
                  : 'listings:report.submittedFeedback',
              });
            }
          }}
          listingId={listing.id}
          listingTitle={listing.title}
          reporterId={user.id}
        />
      )}
    </div>
  );
}
