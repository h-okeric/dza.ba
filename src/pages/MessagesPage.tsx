import * as React from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Info,
  Loader2,
  MessageSquare,
  RefreshCw,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ChatThread } from '@/components/messages/ChatThread';
import { ConversationList } from '@/components/messages/ConversationList';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { useUnreadMessages } from '@/hooks/useUnreadMessages';
import {
  translateMessage,
  type TranslatableMessage,
} from '@/lib/i18n-message';
import {
  fetchConversationDetail,
  fetchConversationsForUser,
  fetchDraftListingContext,
  fetchMessages,
  findExistingConversation,
  isListingOpenForMessaging,
  markConversationRead,
  MAX_MESSAGE_LENGTH,
  sendMessage,
  startConversationAndSendMessage,
  type ConversationDetail,
  type ConversationListItem,
  type DraftListingContext,
} from '@/lib/messages';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';
import type { Message } from '@/types/database';

export interface MessagesPageProps {
  isDraftRoute?: boolean;
}

function mergeMessageById(existing: Message[], incoming: Message): Message[] {
  const index = existing.findIndex((item) => item.id === incoming.id);
  if (index >= 0) {
    const next = [...existing];
    next[index] = incoming;
    return next;
  }
  return [...existing, incoming];
}

export function MessagesPage({ isDraftRoute = false }: MessagesPageProps) {
  const { conversationId } = useParams<{ conversationId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { t } = useTranslation(['messages', 'common']);
  const { user } = useAuth();
  const { refreshUnreadCount } = useUnreadMessages();

  const draftListingId = isDraftRoute ? searchParams.get('listing') : null;
  const hasActivePane = Boolean(isDraftRoute || conversationId);

  // Inbox state (keyed by userId + reloadNonce to avoid synchronous setState in effects)
  const [inboxReloadNonce, setInboxReloadNonce] = React.useState(0);
  const inboxTargetKey =
    user && isSupabaseConfigured ? `${user.id}:${inboxReloadNonce}` : null;
  const [inboxState, setInboxState] = React.useState<{
    key: string | null;
    conversations: ConversationListItem[];
    error: string | null;
  }>({
    key: null,
    conversations: [],
    error: null,
  });

  // Active thread state (keyed by conversationId + reloadNonce)
  const [threadReloadNonce, setThreadReloadNonce] = React.useState(0);
  const threadTargetKey =
    !isDraftRoute && conversationId && user && isSupabaseConfigured
      ? `${conversationId}:${user.id}:${threadReloadNonce}`
      : null;
  const [threadState, setThreadState] = React.useState<{
    key: string | null;
    conversation: ConversationDetail | null;
    messages: Message[];
    notFound: boolean;
    error: string | null;
  }>({
    key: null,
    conversation: null,
    messages: [],
    notFound: false,
    error: null,
  });

  // Draft mode state (keyed by listingId + userId)
  const draftTargetKey =
    isDraftRoute && draftListingId && user && isSupabaseConfigured
      ? `${draftListingId}:${user.id}`
      : null;
  const [draftState, setDraftState] = React.useState<{
    key: string | null;
    context: DraftListingContext | null;
    notFound: boolean;
    error: string | null;
  }>({
    key: null,
    context: null,
    notFound: false,
    error: null,
  });

  // Composer state keyed by active route so switching threads resets cleanly without useEffect
  const activeComposerKey = isDraftRoute
    ? `draft:${draftListingId ?? ''}`
    : `thread:${conversationId ?? ''}`;
  const [composerState, setComposerState] = React.useState<{
    key: string;
    value: string;
    error: TranslatableMessage | null;
  }>({
    key: activeComposerKey,
    value: '',
    error: null,
  });
  const [isSending, setIsSending] = React.useState(false);

  const composerValue =
    composerState.key === activeComposerKey ? composerState.value : '';
  const sendError =
    composerState.key === activeComposerKey ? composerState.error : null;

  const setComposerValue = (nextValue: string) => {
    setComposerState({
      key: activeComposerKey,
      value: nextValue,
      error: null,
    });
  };

  const setSendError = (nextError: TranslatableMessage | null) => {
    setComposerState((prev) => ({
      key: activeComposerKey,
      value: prev.key === activeComposerKey ? prev.value : '',
      error: nextError,
    }));
  };

  const conversationIdRef = React.useRef(conversationId);
  const isDraftRouteRef = React.useRef(isDraftRoute);

  React.useEffect(() => {
    conversationIdRef.current = conversationId;
    isDraftRouteRef.current = isDraftRoute;
  }, [conversationId, isDraftRoute]);

  const refreshInboxSilently = React.useCallback(async () => {
    if (!user || !isSupabaseConfigured || !inboxTargetKey) {
      return;
    }

    const result = await fetchConversationsForUser(user.id);
    if (result.error) {
      return;
    }

    const activeId = !isDraftRouteRef.current
      ? conversationIdRef.current
      : undefined;
    const normalizedConversations = activeId
      ? result.conversations.map((item) =>
          item.id === activeId ? { ...item, unreadCount: 0 } : item,
        )
      : result.conversations;

    setInboxState({
      key: inboxTargetKey,
      conversations: normalizedConversations,
      error: null,
    });
  }, [user, inboxTargetKey]);

  // Load inbox on mount & manual retry
  React.useEffect(() => {
    if (!inboxTargetKey || !user) {
      return;
    }

    let isMounted = true;

    const load = async () => {
      const result = await fetchConversationsForUser(user.id);
      if (!isMounted) {
        return;
      }

      setInboxState({
        key: inboxTargetKey,
        conversations: result.error ? [] : result.conversations,
        error: result.error,
      });
    };

    void load();

    return () => {
      isMounted = false;
    };
  }, [inboxTargetKey, user]);

  // Realtime subscription to keep inbox list fresh
  React.useEffect(() => {
    if (!user || !isSupabaseConfigured) {
      return;
    }

    const channel = supabase
      .channel(`inbox-updates:${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'conversations',
        },
        () => {
          void refreshInboxSilently();
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
        },
        () => {
          void refreshInboxSilently();
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'messages',
        },
        () => {
          void refreshInboxSilently();
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user, refreshInboxSilently]);

  // Refresh inbox & active conversation participant metadata when tab regains focus
  React.useEffect(() => {
    if (!user || !isSupabaseConfigured) {
      return;
    }

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'hidden') {
        return;
      }
      void refreshInboxSilently();
      const activeId = !isDraftRouteRef.current ? conversationIdRef.current : undefined;
      if (activeId) {
        void fetchConversationDetail(activeId).then((detailRes) => {
          if (!detailRes.error && detailRes.conversation) {
            const freshConversation = detailRes.conversation;
            setThreadState((prev) =>
              prev.conversation?.id === freshConversation.id
                ? { ...prev, conversation: freshConversation }
                : prev,
            );
          }
        });
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [user, refreshInboxSilently]);

  // Load active conversation thread
  React.useEffect(() => {
    if (!threadTargetKey || !conversationId || !user) {
      return;
    }

    let isMounted = true;

    const loadThread = async () => {
      const [detailRes, messagesRes] = await Promise.all([
        fetchConversationDetail(conversationId),
        fetchMessages(conversationId),
      ]);

      if (!isMounted) {
        return;
      }

      if (detailRes.notFound) {
        setThreadState({
          key: threadTargetKey,
          conversation: null,
          messages: [],
          notFound: true,
          error: null,
        });
        return;
      }

      if (detailRes.error || messagesRes.error || !detailRes.conversation) {
        setThreadState({
          key: threadTargetKey,
          conversation: null,
          messages: [],
          notFound: false,
          error: detailRes.error ?? messagesRes.error ?? 'Failed to load',
        });
        return;
      }

      setThreadState({
        key: threadTargetKey,
        conversation: detailRes.conversation,
        messages: messagesRes.messages,
        notFound: false,
        error: null,
      });

      // Keep inbox participant metadata in sync when opening a conversation
      void refreshInboxSilently();

      const readRes = await markConversationRead(conversationId);
      if (!isMounted) {
        return;
      }

      if (readRes.updatedCount > 0) {
        setInboxState((prev) => ({
          ...prev,
          conversations: prev.conversations.map((item) =>
            item.id === conversationId ? { ...item, unreadCount: 0 } : item,
          ),
        }));
        void refreshUnreadCount();
      }
    };

    void loadThread();

    return () => {
      isMounted = false;
    };
  }, [threadTargetKey, conversationId, user, refreshUnreadCount, refreshInboxSilently]);

  // Realtime subscription for messages inside active conversation
  React.useEffect(() => {
    if (!threadTargetKey || !conversationId || !user || !isSupabaseConfigured) {
      return;
    }

    const channel = supabase
      .channel(`thread-messages:${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const incoming = payload.new as Message;
          if (!incoming?.id) {
            return;
          }

          setThreadState((prev) =>
            prev.key === threadTargetKey
              ? {
                  ...prev,
                  messages: mergeMessageById(prev.messages, incoming),
                }
              : prev,
          );

          if (incoming.sender_id !== user.id) {
            void markConversationRead(conversationId).then(() => {
              setInboxState((prev) => ({
                ...prev,
                conversations: prev.conversations.map((item) =>
                  item.id === conversationId ? { ...item, unreadCount: 0 } : item,
                ),
              }));
              void refreshInboxSilently();
              void refreshUnreadCount();
            });
          }
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const updated = payload.new as Message;
          if (!updated?.id) {
            return;
          }

          setThreadState((prev) =>
            prev.key === threadTargetKey
              ? {
                  ...prev,
                  messages: mergeMessageById(prev.messages, updated),
                }
              : prev,
          );
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [threadTargetKey, conversationId, user, refreshUnreadCount, refreshInboxSilently]);

  // Load draft listing context (`/messages/new?listing=...`)
  React.useEffect(() => {
    if (!draftTargetKey || !draftListingId || !user) {
      return;
    }

    let isMounted = true;

    const loadDraft = async () => {
      const [draftRes, existingRes] = await Promise.all([
        fetchDraftListingContext(draftListingId),
        findExistingConversation(draftListingId, user.id),
      ]);

      if (!isMounted) {
        return;
      }

      if (existingRes.conversationId) {
        navigate(`/messages/${existingRes.conversationId}`, { replace: true });
        return;
      }

      if (draftRes.notFound) {
        setDraftState({
          key: draftTargetKey,
          context: null,
          notFound: true,
          error: null,
        });
        return;
      }

      if (draftRes.error || !draftRes.draft) {
        setDraftState({
          key: draftTargetKey,
          context: null,
          notFound: false,
          error: draftRes.error ?? 'Failed to load',
        });
        return;
      }

      setDraftState({
        key: draftTargetKey,
        context: draftRes.draft,
        notFound: false,
        error: null,
      });
    };

    void loadDraft();

    return () => {
      isMounted = false;
    };
  }, [draftTargetKey, draftListingId, user, navigate]);

  const isLoadingInbox =
    Boolean(inboxTargetKey) && inboxState.key !== inboxTargetKey;
  const conversations =
    inboxTargetKey && inboxState.key === inboxTargetKey
      ? inboxState.conversations
      : [];
  const inboxError =
    inboxTargetKey && inboxState.key === inboxTargetKey ? inboxState.error : null;

  const isLoadingThread =
    Boolean(threadTargetKey) && threadState.key !== threadTargetKey;
  const activeConversation =
    threadTargetKey && threadState.key === threadTargetKey
      ? threadState.conversation
      : null;
  const messages =
    threadTargetKey && threadState.key === threadTargetKey
      ? threadState.messages
      : [];
  const threadNotFound =
    Boolean(threadTargetKey) &&
    threadState.key === threadTargetKey &&
    threadState.notFound;
  const threadError =
    threadTargetKey && threadState.key === threadTargetKey
      ? threadState.error
      : null;

  const isLoadingDraft =
    Boolean(draftTargetKey) && draftState.key !== draftTargetKey;
  const draftContext =
    draftTargetKey && draftState.key === draftTargetKey
      ? draftState.context
      : null;
  const draftNotFound =
    isDraftRoute &&
    (!draftListingId ||
      (draftState.key === draftTargetKey && draftState.notFound));
  const draftError =
    draftTargetKey && draftState.key === draftTargetKey ? draftState.error : null;

  const handleSendInThread = async () => {
    if (!user || !conversationId || !activeConversation || !threadTargetKey) {
      return;
    }

    const trimmed = composerValue.trim();
    if (!trimmed) {
      setSendError({ key: 'messages:composer.errorEmpty' });
      return;
    }

    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      setSendError({
        key: 'messages:composer.errorTooLong',
        params: { max: MAX_MESSAGE_LENGTH },
      });
      return;
    }

    setSendError(null);
    setIsSending(true);

    try {
      const result = await sendMessage(conversationId, user.id, trimmed);
      if (result.error || !result.message) {
        setSendError({
          key:
            result.errorCode === '42501' || result.errorCode === 'P0001'
              ? 'messages:composer.errorClosed'
              : 'messages:composer.errorSendFailed',
        });
        return;
      }

      const sentMessage = result.message;
      setThreadState((prev) =>
        prev.key === threadTargetKey
          ? {
              ...prev,
              messages: mergeMessageById(prev.messages, sentMessage),
            }
          : prev,
      );
      setComposerValue('');
      void refreshInboxSilently();
    } finally {
      setIsSending(false);
    }
  };

  const handleSendInDraft = async () => {
    if (!user || !draftContext) {
      return;
    }

    const trimmed = composerValue.trim();
    if (!trimmed) {
      setSendError({ key: 'messages:composer.errorEmpty' });
      return;
    }

    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      setSendError({
        key: 'messages:composer.errorTooLong',
        params: { max: MAX_MESSAGE_LENGTH },
      });
      return;
    }

    setSendError(null);
    setIsSending(true);

    try {
      const result = await startConversationAndSendMessage({
        listingId: draftContext.listing.id,
        posterId: draftContext.listing.user_id,
        inquirerId: user.id,
        body: trimmed,
      });

      if (result.error || !result.conversationId) {
        setSendError({
          key:
            result.errorCode === '42501' || result.errorCode === 'P0001'
              ? 'messages:composer.errorClosed'
              : 'messages:composer.errorSendFailed',
        });
        return;
      }

      setComposerValue('');
      void refreshInboxSilently();
      navigate(`/messages/${result.conversationId}`, { replace: true });
    } finally {
      setIsSending(false);
    }
  };

  if (!isSupabaseConfigured) {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {t('messages:page.title')}
          </h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            {t('messages:page.subtitle')}
          </p>
        </div>

        <Alert variant="info">
          <Info aria-hidden="true" />
          <div>
            <AlertTitle>{t('messages:notConfigured.title')}</AlertTitle>
            <AlertDescription>
              {t('messages:notConfigured.description')}
            </AlertDescription>
          </div>
        </Alert>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const renderRightPane = () => {
    // 1. Draft mode (`/messages/new?listing=...`)
    if (isDraftRoute) {
      if (isLoadingDraft) {
        return (
          <div
            className="flex h-full min-h-[420px] flex-col items-center justify-center gap-3 p-6 text-sm text-muted-foreground"
            aria-busy="true"
          >
            <Loader2 className="size-6 animate-spin text-primary" aria-hidden="true" />
            <span>{t('messages:thread.loading')}</span>
          </div>
        );
      }

      if (draftNotFound || !draftContext) {
        return (
          <div className="flex h-full min-h-[420px] flex-col items-center justify-center p-6 text-center">
            <span className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <Info className="size-6" aria-hidden="true" />
            </span>
            <h2 className="text-lg font-semibold text-foreground">
              {draftError
                ? t('messages:thread.errorTitle')
                : t('messages:thread.draftMissingListingTitle')}
            </h2>
            <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
              {draftError
                ? t('messages:thread.errorDescription')
                : t('messages:thread.draftMissingListingDescription')}
            </p>
            <Button asChild variant="outline" className="mt-5 min-h-11">
              <Link to="/messages">
                <ArrowLeft aria-hidden="true" />
                <span>{t('messages:thread.backToInbox')}</span>
              </Link>
            </Button>
          </div>
        );
      }

      if (draftContext.listing.user_id === user.id) {
        return (
          <div className="flex h-full min-h-[420px] flex-col items-center justify-center p-6 text-center">
            <span className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <Info className="size-6" aria-hidden="true" />
            </span>
            <h2 className="text-lg font-semibold text-foreground">
              {t('messages:thread.ownListingTitle')}
            </h2>
            <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
              {t('messages:thread.ownListingDescription')}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <Button asChild variant="outline" className="min-h-11">
                <Link to="/messages">
                  <ArrowLeft aria-hidden="true" />
                  <span>{t('messages:thread.backToInbox')}</span>
                </Link>
              </Button>
              <Button asChild className="min-h-11">
                <Link to={`/listings/${draftContext.listing.id}`}>
                  <span>{t('messages:thread.viewListing')}</span>
                </Link>
              </Button>
            </div>
          </div>
        );
      }

      if (!isListingOpenForMessaging(draftContext.listing)) {
        return (
          <div className="flex h-full min-h-[420px] flex-col items-center justify-center p-6 text-center">
            <span className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <Info className="size-6" aria-hidden="true" />
            </span>
            <h2 className="text-lg font-semibold text-foreground">
              {t('messages:thread.draftClosedTitle')}
            </h2>
            <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
              {t('messages:thread.draftClosedDescription')}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <Button asChild variant="outline" className="min-h-11">
                <Link to="/messages">
                  <ArrowLeft aria-hidden="true" />
                  <span>{t('messages:thread.backToInbox')}</span>
                </Link>
              </Button>
              <Button asChild className="min-h-11">
                <Link to={`/listings/${draftContext.listing.id}`}>
                  <span>{t('messages:thread.viewListing')}</span>
                </Link>
              </Button>
            </div>
          </div>
        );
      }

      return (
        <ChatThread
          listing={draftContext.listing}
          otherParticipant={draftContext.poster}
          currentUserId={user.id}
          messages={[]}
          isDraft
          composerValue={composerValue}
          onComposerChange={setComposerValue}
          onSendMessage={handleSendInDraft}
          isSending={isSending}
          sendError={sendError ? translateMessage(t, sendError) : null}
        />
      );
    }

    // 2. Active conversation (`/messages/:conversationId`)
    if (conversationId) {
      if (isLoadingThread) {
        return (
          <div
            className="flex h-full min-h-[420px] flex-col items-center justify-center gap-3 p-6 text-sm text-muted-foreground"
            aria-busy="true"
          >
            <Loader2 className="size-6 animate-spin text-primary" aria-hidden="true" />
            <span>{t('messages:thread.loading')}</span>
          </div>
        );
      }

      if (threadNotFound) {
        return (
          <div className="flex h-full min-h-[420px] flex-col items-center justify-center p-6 text-center">
            <span className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <Info className="size-6" aria-hidden="true" />
            </span>
            <h2 className="text-lg font-semibold text-foreground">
              {t('messages:thread.notFoundTitle')}
            </h2>
            <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
              {t('messages:thread.notFoundDescription')}
            </p>
            <Button asChild variant="outline" className="mt-5 min-h-11">
              <Link to="/messages">
                <ArrowLeft aria-hidden="true" />
                <span>{t('messages:thread.backToInbox')}</span>
              </Link>
            </Button>
          </div>
        );
      }

      if (threadError || !activeConversation) {
        return (
          <div className="flex h-full min-h-[420px] flex-col items-center justify-center p-6">
            <Alert variant="destructive" className="max-w-md">
              <AlertCircle aria-hidden="true" />
              <div className="flex flex-1 flex-col gap-3">
                <div>
                  <AlertTitle>{t('messages:thread.errorTitle')}</AlertTitle>
                  <AlertDescription>
                    {t('messages:thread.errorDescription')}
                  </AlertDescription>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setThreadReloadNonce((prev) => prev + 1)}
                    className="min-h-11 sm:min-h-9"
                  >
                    <RefreshCw aria-hidden="true" />
                    <span>{t('messages:thread.retry')}</span>
                  </Button>
                  <Button
                    asChild
                    variant="ghost"
                    size="sm"
                    className="min-h-11 sm:min-h-9"
                  >
                    <Link to="/messages">
                      <ArrowLeft aria-hidden="true" />
                      <span>{t('messages:thread.backToInbox')}</span>
                    </Link>
                  </Button>
                </div>
              </div>
            </Alert>
          </div>
        );
      }

      const otherParticipant =
        activeConversation.poster_id === user.id
          ? activeConversation.inquirer
          : activeConversation.poster;

      return (
        <ChatThread
          listing={activeConversation.listing}
          otherParticipant={otherParticipant}
          currentUserId={user.id}
          messages={messages}
          composerValue={composerValue}
          onComposerChange={setComposerValue}
          onSendMessage={handleSendInThread}
          isSending={isSending}
          sendError={sendError ? translateMessage(t, sendError) : null}
        />
      );
    }

    // 3. Desktop empty selection state (`/messages`)
    return (
      <div className="hidden h-full min-h-[520px] flex-col items-center justify-center px-6 py-12 text-center lg:flex">
        <span className="mb-3 flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
          <MessageSquare className="size-7" aria-hidden="true" />
        </span>
        <h2 className="text-lg font-semibold text-foreground">
          {t('messages:inbox.selectThreadTitle')}
        </h2>
        <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
          {t('messages:inbox.selectThreadDescription')}
        </p>
      </div>
    );
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-8">
      {/* Page Header (visually hidden on mobile when viewing an active thread, kept for screen readers) */}
      <div
        className={cn(
          'mb-4 space-y-1 sm:mb-6',
          hasActivePane && 'sr-only lg:not-sr-only',
        )}
      >
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {t('messages:page.title')}
        </h1>
        <p className="text-sm text-muted-foreground sm:text-base">
          {t('messages:page.subtitle')}
        </p>
      </div>

      {/* Split-Pane Inbox on Desktop (>= 1024px), Single-Pane on Mobile */}
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs lg:grid lg:h-[calc(100vh-13.5rem)] lg:min-h-[580px] lg:max-h-[820px] lg:grid-cols-[340px_minmax(0,1fr)]">
        {/* Left Pane: Conversation List */}
        <section
          aria-label={t('messages:inbox.heading')}
          className={cn(
            'flex flex-col border-border lg:h-full lg:overflow-hidden lg:border-r',
            hasActivePane ? 'hidden lg:flex' : 'flex',
          )}
        >
          <div className="border-b border-border bg-muted/30 px-4 py-3">
            <h2 className="text-sm font-semibold tracking-tight text-foreground">
              {t('messages:inbox.heading')}
            </h2>
          </div>

          <div className="flex-1 overflow-y-auto">
            <ConversationList
              conversations={conversations}
              currentUserId={user.id}
              activeConversationId={conversationId}
              isLoading={isLoadingInbox}
              error={inboxError}
              onRetry={() => setInboxReloadNonce((prev) => prev + 1)}
            />
          </div>
        </section>

        {/* Right Pane: Active Thread / Draft / Desktop Empty State */}
        <section
          className={cn(
            'flex flex-col lg:h-full lg:overflow-hidden',
            hasActivePane ? 'flex' : 'hidden lg:flex',
          )}
        >
          {renderRightPane()}
        </section>
      </div>
    </div>
  );
}
