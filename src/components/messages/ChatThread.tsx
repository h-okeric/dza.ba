import * as React from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Clock,
  ExternalLink,
  Gift,
  HandHeart,
  Info,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ListingCategoryIcon } from '@/components/listings/ListingCategoryIcon';
import { MessageComposer } from '@/components/messages/MessageComposer';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ProfileAvatar } from '@/components/ui/profile-avatar';
import {
  getListingStatusBadgeClasses,
  UNVERIFIED_ORG_BADGE_CLASSES,
} from '@/lib/badge-styles';
import { getEffectiveStatus } from '@/lib/listing-detail';
import {
  isListingOpenForMessaging,
  type ConversationListingSummary,
  type ConversationParticipant,
} from '@/lib/messages';
import { cn } from '@/lib/utils';
import type { ListingStatus, Message } from '@/types/database';

const SAFETY_TIP_DISMISSED_KEY = 'dza-chat-safety-tip-dismissed';

export interface ChatThreadProps {
  listing: ConversationListingSummary | null;
  otherParticipant: ConversationParticipant | null;
  currentUserId: string;
  messages: Message[];
  isDraft?: boolean;
  composerValue: string;
  onComposerChange: (nextValue: string) => void;
  onSendMessage: () => Promise<void> | void;
  isSending: boolean;
  sendError: string | null;
}

function formatMessageTimestamp(isoDate: string, language: string): string {
  const timestamp = Date.parse(isoDate);
  if (Number.isNaN(timestamp)) {
    return '';
  }

  const date = new Date(timestamp);
  const now = new Date();
  const isSameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const locale = language.startsWith('bs') ? 'bs-BA' : 'en-GB';
  try {
    if (isSameDay) {
      return new Intl.DateTimeFormat(locale, {
        hour: '2-digit',
        minute: '2-digit',
      }).format(date);
    }

    return new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return date.toLocaleTimeString();
  }
}

function getInitialSafetyTipDismissed(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    return window.localStorage.getItem(SAFETY_TIP_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

export function ChatThread({
  listing,
  otherParticipant,
  currentUserId,
  messages,
  isDraft = false,
  composerValue,
  onComposerChange,
  onSendMessage,
  isSending,
  sendError,
}: ChatThreadProps) {
  const { t, i18n } = useTranslation(['messages', 'listings', 'common']);
  const [safetyTipDismissed, setSafetyTipDismissed] = React.useState<boolean>(
    getInitialSafetyTipDismissed,
  );
  const [failedCoverSrc, setFailedCoverSrc] = React.useState<string | null>(null);

  const messagesEndRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length]);

  const handleDismissSafetyTip = () => {
    setSafetyTipDismissed(true);
    try {
      window.localStorage.setItem(SAFETY_TIP_DISMISSED_KEY, '1');
    } catch {
      // Ignore storage write errors
    }
  };

  const isOffer = listing?.type === 'offer';
  const effectiveStatus: ListingStatus | null = listing
    ? getEffectiveStatus(listing)
    : null;
  const isOpen = isListingOpenForMessaging(listing);
  const coverImage = listing?.image_urls?.[0] ?? null;

  const otherName =
    otherParticipant?.display_name || t('listings:card.communityMember');
  const isOrganization = otherParticipant?.account_type === 'organization';
  const isVerifiedOrg = isOrganization && Boolean(otherParticipant?.is_verified);

  const quickReplies = React.useMemo(() => {
    if (!listing || !isOpen) {
      return [];
    }
    if (listing.type === 'offer') {
      return [
        t('messages:thread.quickReplies.offer.available'),
        t('messages:thread.quickReplies.offer.pickup'),
        t('messages:thread.quickReplies.offer.details'),
      ];
    }
    return [
      t('messages:thread.quickReplies.need.help'),
      t('messages:thread.quickReplies.need.arrange'),
      t('messages:thread.quickReplies.need.details'),
    ];
  }, [listing, isOpen, t]);

  const closedBannerMessage =
    effectiveStatus === 'fulfilled'
      ? t('messages:thread.closedBannerFulfilled')
      : effectiveStatus === 'expired'
        ? t('messages:thread.closedBannerExpired')
        : t('messages:thread.closedBannerGeneric');

  return (
    <div className="flex h-full min-h-[520px] flex-col bg-background lg:min-h-[600px]">
      {/* Thread Header: Back (mobile) + Participant + Linked Listing */}
      <div className="border-b border-border bg-card px-3 py-3 sm:px-4">
        <div className="flex items-start gap-2.5 sm:gap-3">
          <Button
            asChild
            variant="ghost"
            size="icon"
            className="min-h-11 min-w-11 shrink-0 lg:hidden"
          >
            <Link to="/messages" aria-label={t('messages:thread.backToInbox')}>
              <ArrowLeft className="size-5" aria-hidden="true" />
            </Link>
          </Button>

          {/* Listing Thumbnail */}
          <div className="size-11 shrink-0 overflow-hidden rounded-lg border border-border bg-muted sm:size-12">
            {coverImage && failedCoverSrc !== coverImage ? (
              <img
                src={coverImage}
                alt=""
                onError={() => setFailedCoverSrc(coverImage)}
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
                <Info className="size-5" aria-hidden="true" />
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            {/* Other Participant Avatar + Name + Verification/Account Badge */}
            <div className="flex flex-wrap items-center gap-1.5">
              <ProfileAvatar
                src={otherParticipant?.avatar_url}
                alt=""
                isOrganization={isOrganization}
                className="size-6 border border-border"
                iconClassName="size-3.5"
              />
              <h2 className="truncate text-sm font-semibold text-foreground sm:text-base">
                {otherParticipant?.id ? (
                  <Link
                    to={`/profiles/${otherParticipant.id}`}
                    className="rounded-sm underline-offset-4 transition-colors hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {otherName}
                  </Link>
                ) : (
                  otherName
                )}
              </h2>

              {isOrganization ? (
                isVerifiedOrg ? (
                  <Badge variant="offer" className="px-1.5 py-0 text-[10px]">
                    <BadgeCheck className="size-3" aria-hidden="true" />
                    <span>{t('common:listings.verifiedOrg')}</span>
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className={cn(
                      'px-1.5 py-0 text-[10px]',
                      UNVERIFIED_ORG_BADGE_CLASSES,
                    )}
                  >
                    <Info className="size-3" aria-hidden="true" />
                    <span>{t('common:listings.unverifiedOrg')}</span>
                  </Badge>
                )
              ) : (
                <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
                  <User className="size-3" aria-hidden="true" />
                  <span>{t('common:listings.accountTypes.individual')}</span>
                </Badge>
              )}
            </div>

            {/* Linked Listing Summary */}
            {listing ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge
                  variant={isOffer ? 'offer' : 'need'}
                  className="px-1.5 py-0 text-[10px]"
                >
                  {isOffer ? (
                    <Gift className="size-2.5" aria-hidden="true" />
                  ) : (
                    <HandHeart className="size-2.5" aria-hidden="true" />
                  )}
                  <span>{t(`common:listings.types.${listing.type}`)}</span>
                </Badge>

                {effectiveStatus && (
                  <Badge
                    variant="outline"
                    className={cn(
                      'px-1.5 py-0 text-[10px]',
                      getListingStatusBadgeClasses(effectiveStatus),
                    )}
                  >
                    <Clock className="size-2.5" aria-hidden="true" />
                    <span>{t(`common:listings.statuses.${effectiveStatus}`)}</span>
                  </Badge>
                )}

                <Link
                  to={`/listings/${listing.id}`}
                  className="inline-flex min-w-0 items-center gap-1 rounded py-1.5 text-xs font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:py-0"
                >
                  <span className="truncate">{listing.title}</span>
                  <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                {t('messages:inbox.listingUnavailable')}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Banners: Safety Tip + Reserved/Closed Status */}
      <div className="space-y-2 border-b border-border/60 bg-muted/20 px-3 py-2.5 empty:hidden sm:px-4">
        {!safetyTipDismissed && (
          <div className="flex items-start justify-between gap-2 rounded-lg border border-offer-border/60 bg-offer-bg/40 px-3 py-2 text-xs text-offer-foreground">
            <div className="flex items-start gap-2">
              <ShieldCheck
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <p className="leading-relaxed">{t('messages:thread.safetyTip')}</p>
            </div>
            <button
              type="button"
              onClick={handleDismissSafetyTip}
              aria-label={t('messages:thread.dismissSafetyTip')}
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md text-offer-foreground/80 transition-colors hover:bg-offer-bg hover:text-offer-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:size-7 sm:min-h-0 sm:min-w-0"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {isOpen && effectiveStatus === 'reserved' && (
          <Alert variant="info" className="py-2.5">
            <Info aria-hidden="true" />
            <AlertDescription className="text-xs">
              {t('messages:thread.reservedBanner')}
            </AlertDescription>
          </Alert>
        )}

        {!isOpen && (
          <Alert variant="info" className="py-2.5">
            <Clock aria-hidden="true" />
            <AlertDescription className="text-xs">
              {closedBannerMessage}
            </AlertDescription>
          </Alert>
        )}
      </div>

      {/* Message Log */}
      <div
        role="log"
        aria-live="polite"
        aria-label={t('messages:thread.messagesLogLabel')}
        className="flex-1 space-y-3 overflow-y-auto px-3 py-4 sm:px-4"
      >
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center py-8 text-center">
            <p className="max-w-sm text-sm text-muted-foreground">
              {isDraft
                ? t('messages:thread.draftIntro', { name: otherName })
                : t('messages:thread.emptyThread')}
            </p>

            {quickReplies.length > 0 && (
              <div
                className="mt-4 flex max-w-md flex-wrap justify-center gap-2"
                role="group"
                aria-label={t('messages:thread.quickRepliesLabel')}
              >
                {quickReplies.map((reply) => (
                  <button
                    key={reply}
                    type="button"
                    onClick={() => onComposerChange(reply)}
                    className="min-h-11 rounded-full border border-border bg-card px-3.5 py-2 text-xs font-medium text-foreground shadow-2xs transition-colors hover:border-primary/40 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9"
                  >
                    {reply}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          messages.map((message) => {
            const isMine = message.sender_id === currentUserId;
            const formattedTime = formatMessageTimestamp(
              message.created_at,
              i18n.language,
            );

            return (
              <div
                key={message.id}
                className={cn(
                  'flex flex-col',
                  isMine ? 'items-end' : 'items-start',
                )}
              >
                <div
                  className={cn(
                    'max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-2xs sm:max-w-[75%]',
                    isMine
                      ? 'rounded-br-sm bg-primary text-primary-foreground'
                      : 'rounded-bl-sm border border-border bg-card text-foreground',
                  )}
                >
                  <p className="whitespace-pre-wrap break-words">{message.body}</p>
                </div>

                {formattedTime && (
                  <time
                    dateTime={message.created_at}
                    className="mt-1 px-1 text-[11px] text-muted-foreground"
                  >
                    {formattedTime}
                  </time>
                )}
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Composer (only when listing is open) */}
      {isOpen && (
        <MessageComposer
          value={composerValue}
          onChange={onComposerChange}
          onSend={onSendMessage}
          isSending={isSending}
          error={sendError}
        />
      )}
    </div>
  );
}
