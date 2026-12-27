import {
  BadgeCheck,
  Camera,
  Clock,
  Gift,
  Globe,
  HandHeart,
  Info,
  Package,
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
  VERIFIED_ORG_BADGE_CLASSES,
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
  const quantityLabel = listing.is_unlimited
    ? t('listings:quantity.unlimited')
    : listing.quantity !== null
      ? t('listings:quantity.shortCount', { count: listing.quantity })
      : null;

  const regionLabel = listing.region ? t(`common:regions.${listing.region}`) : null;
  const shortLocationText =
    listing.city ??
    regionLabel ??
    (listing.is_remote
      ? t('common:listings.onlineRemote')
      : t('listings:card.locationNotSpecified'));

  const relativeTime = formatRelativeTime(listing.created_at, i18n.language, t);

  const profile = listing.profiles;
  const isOrganization = profile?.account_type === 'organization';
  const isVerifiedOrg = isOrganization && Boolean(profile?.is_verified);

  return (
    <article
      className={cn(
        'group relative flex h-full flex-col overflow-hidden rounded-[6px] border border-border bg-card text-card-foreground transition-colors duration-150 ease-out',
        'hover:border-outline-hover',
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
        {/* 1. Visual header (4:3 editorial ratio) */}
        <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-border bg-secondary">
          {coverUrl ? (
            <img
              src={coverUrl}
              alt={listing.title}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 bg-secondary px-4 text-center text-muted-foreground">
              <span className="flex size-12 items-center justify-center rounded-[4px] border border-border bg-card text-foreground">
                <ListingCategoryIcon category={listing.category} className="size-6" />
              </span>
              <span className="line-clamp-1 max-w-full text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                {categoryLabel}
              </span>
            </div>
          )}

          {photoCount > 1 && (
            <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-[4px] border border-border bg-card px-2 py-0.5 text-xs font-semibold tabular-nums text-foreground">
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
          {/* 2. Badges & subtle metadata row */}
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge
              variant={isOffer ? 'offer' : 'need'}
              className="uppercase tracking-[0.04em]"
            >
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
              <Badge variant="outline" className="text-muted-foreground">
                <Globe aria-hidden="true" />
                <span>{t('common:listings.onlineRemote')}</span>
              </Badge>
            )}

            {quantityLabel && (
              <span className="ml-auto text-xs font-medium text-muted-foreground">
                {quantityLabel}
              </span>
            )}
          </div>

          {/* 3. Editorial Newsreader serif title */}
          <h3 className="line-clamp-2 font-heading text-[19px] font-medium leading-[1.3] tracking-[-0.01em] text-card-foreground transition-colors duration-150 ease-out group-hover:text-primary">
            {listing.title}
          </h3>

          {/* 4. Hairline editorial footer: City · relative time | Poster badge */}
          <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
            <span className="min-w-0 truncate tabular-nums">
              <span>{shortLocationText}</span>
              {relativeTime && (
                <>
                  <span className="mx-1" aria-hidden="true">·</span>
                  <time dateTime={listing.created_at}>{relativeTime}</time>
                </>
              )}
            </span>

            {isOrganization ? (
              isVerifiedOrg ? (
                <span
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1 rounded-[4px] border px-1.5 py-0.5 text-[11px] font-semibold',
                    VERIFIED_ORG_BADGE_CLASSES,
                  )}
                >
                  <BadgeCheck
                    className="size-3.5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span className="whitespace-nowrap">
                    {t('common:listings.verifiedOrg')}
                  </span>
                </span>
              ) : (
                <span
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1 rounded-[4px] border px-1.5 py-0.5 text-[11px] font-semibold',
                    UNVERIFIED_ORG_BADGE_CLASSES,
                  )}
                >
                  <Info className="size-3 shrink-0" aria-hidden="true" />
                  <span className="whitespace-nowrap">
                    {t('common:listings.unverifiedOrg')}
                  </span>
                </span>
              )
            ) : (
              <span className="shrink-0 whitespace-nowrap text-[11px] font-semibold text-muted-foreground">
                {t('common:listings.accountTypes.individual')}
              </span>
            )}
          </div>
        </div>
      </Link>
    </article>
  );
}
