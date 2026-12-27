import {
  BadgeCheck,
  Camera,
  Clock,
  Gift,
  Globe,
  HandHeart,
  Info,
  MapPin,
  Package,
  User,
  Wrench,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ListingCategoryIcon } from '@/components/listings/ListingCategoryIcon';
import { SaveListingButton } from '@/components/listings/SaveListingButton';
import { Badge } from '@/components/ui/badge';
import {
  getListingStatusBadgeClasses,
  UNVERIFIED_ORG_BADGE_CLASSES,
} from '@/lib/badge-styles';
import { formatRelativeTime } from '@/lib/format-relative-time';
import type { FeedListing } from '@/lib/listings-feed';
import { cn } from '@/lib/utils';

interface ListingCardProps {
  listing: FeedListing;
  onSaveToggleSuccess?: (listingId: string, nextSaved: boolean) => void;
}

export function ListingCard({ listing, onSaveToggleSuccess }: ListingCardProps) {
  const { t, i18n } = useTranslation(['listings', 'common']);

  const isOffer = listing.type === 'offer';
  const isGoods = listing.kind === 'goods';
  const coverUrl = listing.image_urls[0] ?? null;
  const photoCount = listing.image_urls.length;

  const categoryLabel = t(`listings:categories.${listing.category}`);
  const conditionLabel = listing.condition
    ? t(`listings:conditions.${listing.condition}`)
    : null;
  const quantityLabel = listing.is_unlimited
    ? t('listings:quantity.unlimited')
    : listing.quantity !== null
      ? t('listings:quantity.shortCount', { count: listing.quantity })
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

  const profile = listing.profiles;
  const posterName = profile?.display_name || t('listings:card.communityMember');
  const isOrganization = profile?.account_type === 'organization';
  const isVerifiedOrg = isOrganization && Boolean(profile?.is_verified);

  return (
    <article
      className={cn(
        'group relative flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-xs transition-all',
        'hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md',
        'focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background',
      )}
    >
      {/* Sibling Bookmark Button (never nested inside <a>) */}
      <SaveListingButton
        listing={listing}
        variant="icon"
        onToggleSuccess={onSaveToggleSuccess}
        className="absolute top-2.5 right-2.5 z-10"
      />

      <Link
        to={`/listings/${listing.id}`}
        className="flex h-full flex-1 flex-col focus-visible:outline-none"
      >
        {/* 1. Visual header (16:10 aspect ratio) */}
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
          {coverUrl ? (
            <img
              src={coverUrl}
              alt={listing.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div
              className={cn(
                'flex h-full w-full flex-col items-center justify-center gap-2.5 px-4 text-center',
                isOffer
                  ? 'bg-offer-bg/65 text-offer-foreground'
                  : 'bg-need-bg/70 text-need-foreground',
              )}
            >
              <span
                className={cn(
                  'flex size-12 items-center justify-center rounded-2xl border shadow-xs',
                  isOffer
                    ? 'border-offer-border bg-background/85 text-offer'
                    : 'border-need-border bg-background/85 text-need',
                )}
              >
                <ListingCategoryIcon category={listing.category} className="size-6" />
              </span>
              <span className="line-clamp-1 max-w-full text-xs font-medium opacity-90">
                {categoryLabel}
              </span>
            </div>
          )}

          {photoCount > 1 && (
            <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-full bg-background/90 px-2 py-0.5 text-xs font-medium text-foreground shadow-xs backdrop-blur-xs">
              <Camera className="size-3" aria-hidden="true" />
              <span aria-hidden="true">{photoCount}</span>
              <span className="sr-only">
                {t('listings:card.photoCount', { count: photoCount })}
              </span>
            </span>
          )}
        </div>

        {/* Card body */}
        <div className="flex flex-1 flex-col gap-3 p-4">
          {/* 2. Badges row (Color + Icon + Text) */}
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant={isOffer ? 'offer' : 'need'}>
              {isOffer ? (
                <Gift aria-hidden="true" />
              ) : (
                <HandHeart aria-hidden="true" />
              )}
              <span>
                {isOffer
                  ? t('common:listings.types.offer')
                  : t('common:listings.types.need')}
              </span>
            </Badge>

            <Badge variant="secondary">
              {isGoods ? (
                <Package aria-hidden="true" />
              ) : (
                <Wrench aria-hidden="true" />
              )}
              <span>
                {isGoods
                  ? t('common:listings.kinds.goods')
                  : t('common:listings.kinds.service')}
              </span>
            </Badge>

            {listing.status === 'reserved' && (
              <Badge
                variant="outline"
                className={getListingStatusBadgeClasses('reserved')}
              >
                <Clock aria-hidden="true" />
                <span>{t('common:listings.statuses.reserved')}</span>
              </Badge>
            )}

            {listing.status === 'fulfilled' && (
              <Badge
                variant="outline"
                className={getListingStatusBadgeClasses('fulfilled')}
              >
                <Clock aria-hidden="true" />
                <span>{t('common:listings.statuses.fulfilled')}</span>
              </Badge>
            )}

            {listing.is_remote && (
              <Badge variant="outline" className="border-primary/30 text-primary">
                <Globe aria-hidden="true" />
                <span>{t('common:listings.onlineRemote')}</span>
              </Badge>
            )}
          </div>

          {/* 3. Title, description snippet, and subtle category + condition */}
          <div className="flex flex-1 flex-col gap-1.5">
            <h3 className="line-clamp-2 text-base font-semibold leading-snug tracking-tight text-card-foreground transition-colors group-hover:text-primary">
              {listing.title}
            </h3>

            {listing.description && (
              <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                {listing.description}
              </p>
            )}

            <div className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1 font-medium text-foreground/80">
                <ListingCategoryIcon
                  category={listing.category}
                  className="size-3.5 shrink-0 text-muted-foreground"
                />
                <span className="truncate">{categoryLabel}</span>
              </span>
              {conditionLabel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                    {conditionLabel}
                  </span>
                </>
              )}
              {quantityLabel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                    {quantityLabel}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* 4. Meta footer: location, relative time, poster badge */}
          <div className="flex flex-col gap-2 border-t border-border/80 pt-3 text-xs text-muted-foreground">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex min-w-0 items-center gap-1.5">
                {listing.is_remote && !regionLabel ? (
                  <Globe className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                ) : (
                  <MapPin className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                )}
                <span className="truncate">{locationText}</span>
              </span>

              {relativeTime && (
                <time
                  dateTime={listing.created_at}
                  className="shrink-0 whitespace-nowrap text-muted-foreground"
                >
                  {relativeTime}
                </time>
              )}
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex min-w-0 items-center gap-1.5 text-foreground/85">
                {isOrganization ? (
                  isVerifiedOrg ? (
                    <BadgeCheck
                      className="size-3.5 shrink-0 text-offer"
                      aria-hidden="true"
                    />
                  ) : (
                    <Info
                      className="size-3.5 shrink-0 text-amber-600 dark:text-amber-400"
                      aria-hidden="true"
                    />
                  )
                ) : (
                  <User
                    className="size-3.5 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                )}
                <span className="truncate font-medium">{posterName}</span>
              </span>

              {isOrganization && !isVerifiedOrg ? (
                <Badge
                  variant="outline"
                  className={cn(
                    'shrink-0 whitespace-nowrap px-1.5 py-0 text-[10px]',
                    UNVERIFIED_ORG_BADGE_CLASSES,
                  )}
                >
                  {t('common:listings.unverifiedOrg')}
                </Badge>
              ) : (
                <span
                  className={cn(
                    'shrink-0 whitespace-nowrap text-[11px] font-medium',
                    isVerifiedOrg ? 'text-offer' : 'text-muted-foreground',
                  )}
                >
                  {isVerifiedOrg
                    ? t('common:listings.verifiedOrg')
                    : t('common:listings.accountTypes.individual')}
                </span>
              )}
            </div>
          </div>
        </div>
      </Link>
    </article>
  );
}
