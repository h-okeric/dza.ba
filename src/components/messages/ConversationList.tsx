import * as React from 'react';
import {
  AlertCircle,
  BadgeCheck,
  Building2,
  Gift,
  HandHeart,
  MessageSquare,
  RefreshCw,
  Search,
  User,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ListingCategoryIcon } from '@/components/listings/ListingCategoryIcon';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ProfileAvatar } from '@/components/ui/profile-avatar';
import { formatRelativeTime } from '@/lib/format-relative-time';
import type { ConversationListItem } from '@/lib/messages';
import { cn } from '@/lib/utils';

export interface ConversationListProps {
  conversations: ConversationListItem[];
  currentUserId: string;
  activeConversationId?: string;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

function ConversationListSkeleton() {
  return (
    <div className="divide-y divide-border" aria-busy="true">
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="flex items-start gap-3 p-3.5 sm:p-4">
          <div className="size-12 shrink-0 animate-pulse rounded-lg bg-muted" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="h-4 w-32 animate-pulse rounded bg-muted" />
              <div className="h-3 w-12 animate-pulse rounded bg-muted" />
            </div>
            <div className="h-3.5 w-44 animate-pulse rounded bg-muted" />
            <div className="h-3 w-5/6 animate-pulse rounded bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ConversationList({
  conversations,
  currentUserId,
  activeConversationId,
  isLoading,
  error,
  onRetry,
}: ConversationListProps) {
  const { t, i18n } = useTranslation(['messages', 'listings', 'common']);
  const [failedThumbnails, setFailedThumbnails] = React.useState<Record<string, boolean>>({});

  if (isLoading) {
    return <ConversationListSkeleton />;
  }

  if (error) {
    return (
      <div className="p-4">
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <div className="flex flex-1 flex-col gap-3">
            <div>
              <AlertTitle>{t('messages:inbox.errorTitle')}</AlertTitle>
              <AlertDescription>{t('messages:inbox.errorDescription')}</AlertDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRetry}
              className="min-h-11 self-start sm:min-h-9"
            >
              <RefreshCw aria-hidden="true" />
              <span>{t('messages:inbox.retry')}</span>
            </Button>
          </div>
        </Alert>
      </div>
    );
  }

  if (conversations.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
        <span className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
          <MessageSquare className="size-6" aria-hidden="true" />
        </span>
        <h2 className="text-base font-semibold text-foreground">
          {t('messages:inbox.emptyTitle')}
        </h2>
        <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-muted-foreground sm:text-sm">
          {t('messages:inbox.emptyDescription')}
        </p>
        <Button asChild size="sm" className="mt-5 min-h-11 px-4 sm:min-h-9">
          <Link to="/browse">
            <Search aria-hidden="true" />
            <span>{t('messages:inbox.browseCta')}</span>
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <nav aria-label={t('messages:inbox.navLabel')} className="divide-y divide-border">
      {conversations.map((conversation) => {
        const isActive = conversation.id === activeConversationId;
        const otherParticipant =
          conversation.poster_id === currentUserId
            ? conversation.inquirer
            : conversation.poster;
        const otherName =
          otherParticipant?.display_name || t('listings:card.communityMember');
        const isOrganization = otherParticipant?.account_type === 'organization';
        const isVerifiedOrg = isOrganization && Boolean(otherParticipant?.is_verified);

        const listing = conversation.listing;
        const isOffer = listing?.type === 'offer';
        const coverImage = listing?.image_urls?.[0] ?? null;

        const timestampSource =
          conversation.lastMessage?.created_at ?? conversation.last_message_at;
        const relativeTime = formatRelativeTime(timestampSource, i18n.language, t);

        const lastMessagePreview = conversation.lastMessage
          ? conversation.lastMessage.sender_id === currentUserId
            ? t('messages:inbox.youPrefix', {
                message: conversation.lastMessage.body,
              })
            : conversation.lastMessage.body
          : t('messages:inbox.noMessagesYet');

        const hasUnread = conversation.unreadCount > 0;

        return (
          <Link
            key={conversation.id}
            to={`/messages/${conversation.id}`}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'flex min-h-[76px] items-start gap-3 p-3.5 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:p-4',
              isActive
                ? 'bg-accent/80'
                : hasUnread
                  ? 'bg-primary/[0.04] hover:bg-accent/50'
                  : 'hover:bg-accent/40',
            )}
          >
            {/* Listing Thumbnail or Category Icon */}
            <div className="relative size-12 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
              {coverImage && !failedThumbnails[coverImage] ? (
                <img
                  src={coverImage}
                  alt=""
                  loading="lazy"
                  onError={() =>
                    setFailedThumbnails((prev) => ({ ...prev, [coverImage]: true }))
                  }
                  className="size-full object-cover"
                />
              ) : listing ? (
                <span
                  className={cn(
                    'flex size-full items-center justify-center',
                    isOffer
                      ? 'bg-offer-bg/60 text-offer-foreground'
                      : 'bg-need-bg/70 text-need-foreground',
                  )}
                >
                  <ListingCategoryIcon category={listing.category} className="size-5" />
                </span>
              ) : (
                <span className="flex size-full items-center justify-center text-muted-foreground">
                  <MessageSquare className="size-5" aria-hidden="true" />
                </span>
              )}
            </div>

            {/* Conversation Content */}
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-1.5">
                  <ProfileAvatar
                    src={otherParticipant?.avatar_url}
                    alt=""
                    isOrganization={isOrganization}
                    className="size-5 border border-border"
                    iconClassName="size-3"
                  />
                  <span
                    className={cn(
                      'truncate text-sm text-foreground',
                      hasUnread ? 'font-bold' : 'font-semibold',
                    )}
                  >
                    {otherName}
                  </span>
                  {isVerifiedOrg ? (
                    <BadgeCheck
                      className="size-3.5 shrink-0 text-offer-foreground"
                      aria-label={t('common:listings.verifiedOrg')}
                    />
                  ) : isOrganization ? (
                    <Building2
                      className="size-3.5 shrink-0 text-amber-600 dark:text-amber-400"
                      aria-label={t('common:listings.unverifiedOrg')}
                    />
                  ) : (
                    <User
                      className="size-3.5 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                  )}
                </div>

                {relativeTime && (
                  <time
                    dateTime={timestampSource}
                    className="shrink-0 text-[11px] text-muted-foreground"
                  >
                    {relativeTime}
                  </time>
                )}
              </div>

              {/* Listing Title + Offer/Need badge */}
              <div className="flex items-center gap-1.5">
                {listing && (
                  <Badge
                    variant={isOffer ? 'offer' : 'need'}
                    className="shrink-0 px-1.5 py-0 text-[10px]"
                  >
                    {isOffer ? (
                      <Gift className="size-2.5" aria-hidden="true" />
                    ) : (
                      <HandHeart className="size-2.5" aria-hidden="true" />
                    )}
                    <span>{t(`common:listings.types.${listing.type}`)}</span>
                  </Badge>
                )}
                <p className="truncate text-xs font-medium text-muted-foreground">
                  {listing?.title ?? t('messages:inbox.listingUnavailable')}
                </p>
              </div>

              {/* Last Message Preview + Unread Pill */}
              <div className="flex items-center justify-between gap-2">
                <p
                  className={cn(
                    'truncate text-xs',
                    hasUnread
                      ? 'font-medium text-foreground'
                      : 'text-muted-foreground',
                  )}
                >
                  {lastMessagePreview}
                </p>

                {hasUnread && (
                  <span
                    aria-label={t('messages:inbox.unreadBadgeLabel', {
                      count: conversation.unreadCount,
                    })}
                    className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold leading-none text-primary-foreground"
                  >
                    {conversation.unreadCount > 9 ? '9+' : conversation.unreadCount}
                  </span>
                )}
              </div>
            </div>
          </Link>
        );
      })}
    </nav>
  );
}
