import { isValidUuid } from '@/lib/listing-detail';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type {
  AccountType,
  Conversation,
  Listing,
  ListingCategory,
  ListingKind,
  ListingStatus,
  ListingType,
  Message,
  ProfileContacts,
} from '@/types/database';

export const MAX_MESSAGE_LENGTH = 1500;

export interface ConversationListingSummary {
  id: string;
  title: string;
  type: ListingType;
  kind: ListingKind;
  category: ListingCategory;
  status: ListingStatus;
  expires_at: string;
  image_urls: string[];
}

export interface ConversationParticipant {
  id: string;
  display_name: string;
  account_type: AccountType;
  is_verified: boolean;
  avatar_url: string | null;
}

export interface ConversationLastMessage {
  id: string;
  sender_id: string;
  body: string;
  created_at: string;
  read_at: string | null;
}

export interface ConversationDetail extends Conversation {
  listing: ConversationListingSummary | null;
  poster: ConversationParticipant | null;
  inquirer: ConversationParticipant | null;
}

export interface ConversationListItem extends ConversationDetail {
  lastMessage: ConversationLastMessage | null;
  unreadCount: number;
}

export interface DraftListingContext {
  listing: ConversationListingSummary & { user_id: string };
  poster: ConversationParticipant | null;
}

function normalizeSingleRelation<T>(value: T | T[] | null | undefined): T | null {
  if (!value) {
    return null;
  }
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

/**
 * A listing accepts new conversations and new messages only when its status
 * is `active` or `reserved` and `expires_at` is still in the future.
 */
export function isListingOpenForMessaging(
  listing: Pick<Listing, 'status' | 'expires_at'> | null | undefined,
): boolean {
  if (!listing) {
    return false;
  }

  if (listing.status !== 'active' && listing.status !== 'reserved') {
    return false;
  }

  const expiresAtMs = Date.parse(listing.expires_at);
  return !Number.isNaN(expiresAtMs) && expiresAtMs > Date.now();
}

/**
 * Fetches `profile_contacts` for a given profile ID.
 * Must only be invoked when the current user is authenticated.
 */
export async function fetchProfileContacts(
  profileId: string,
): Promise<ProfileContacts | null> {
  if (!isSupabaseConfigured || !isValidUuid(profileId)) {
    return null;
  }

  const { data, error } = await supabase
    .from('profile_contacts')
    .select('*')
    .eq('profile_id', profileId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return data;
}

/**
 * Checks whether the given user already has a conversation for a listing.
 */
export async function findExistingConversation(
  listingId: string,
  inquirerId: string,
): Promise<{ conversationId: string | null; error: string | null }> {
  if (!isSupabaseConfigured || !isValidUuid(listingId) || !isValidUuid(inquirerId)) {
    return { conversationId: null, error: null };
  }

  const { data, error } = await supabase
    .from('conversations')
    .select('id')
    .eq('listing_id', listingId)
    .eq('inquirer_id', inquirerId)
    .maybeSingle();

  if (error) {
    return { conversationId: null, error: error.message };
  }

  return { conversationId: data?.id ?? null, error: null };
}

interface RawConversationWithRelations extends Conversation {
  listing: ConversationListingSummary | ConversationListingSummary[] | null;
  poster: ConversationParticipant | ConversationParticipant[] | null;
  inquirer: ConversationParticipant | ConversationParticipant[] | null;
  messages?: ConversationLastMessage[] | null;
}

/**
 * Fetches all conversations where the user is either poster or inquirer,
 * enriched with listing summary, both participant profiles, latest message
 * preview, and unread count per conversation.
 */
export async function fetchConversationsForUser(
  userId: string,
): Promise<{ conversations: ConversationListItem[]; error: string | null }> {
  if (!isSupabaseConfigured || !isValidUuid(userId)) {
    return { conversations: [], error: null };
  }

  const { data, error } = await supabase
    .from('conversations')
    .select(
      `
        *,
        listing:listings!conversations_listing_id_fkey(
          id,
          title,
          type,
          kind,
          category,
          status,
          expires_at,
          image_urls
        ),
        poster:profiles!conversations_poster_id_fkey(
          id,
          display_name,
          account_type,
          is_verified,
          avatar_url
        ),
        inquirer:profiles!conversations_inquirer_id_fkey(
          id,
          display_name,
          account_type,
          is_verified,
          avatar_url
        ),
        messages:messages!messages_conversation_id_fkey(
          id,
          sender_id,
          body,
          created_at,
          read_at
        )
      `,
    )
    .or(`poster_id.eq.${userId},inquirer_id.eq.${userId}`)
    .order('last_message_at', { ascending: false })
    .order('created_at', { referencedTable: 'messages', ascending: false })
    .limit(1, { referencedTable: 'messages' });

  if (error) {
    return { conversations: [], error: error.message };
  }

  const rows = (data ?? []) as unknown as RawConversationWithRelations[];
  if (rows.length === 0) {
    return { conversations: [], error: null };
  }

  const conversationIds = rows.map((row) => row.id);
  const unreadByConversation = new Map<string, number>();

  const { data: unreadRows } = await supabase
    .from('messages')
    .select('conversation_id')
    .in('conversation_id', conversationIds)
    .neq('sender_id', userId)
    .is('read_at', null);

  if (unreadRows) {
    for (const row of unreadRows) {
      unreadByConversation.set(
        row.conversation_id,
        (unreadByConversation.get(row.conversation_id) ?? 0) + 1,
      );
    }
  }

  const conversations: ConversationListItem[] = rows.map((row) => {
    const latestMessages = Array.isArray(row.messages) ? row.messages : [];
    return {
      id: row.id,
      listing_id: row.listing_id,
      poster_id: row.poster_id,
      inquirer_id: row.inquirer_id,
      last_message_at: row.last_message_at,
      created_at: row.created_at,
      updated_at: row.updated_at,
      listing: normalizeSingleRelation(row.listing),
      poster: normalizeSingleRelation(row.poster),
      inquirer: normalizeSingleRelation(row.inquirer),
      lastMessage: latestMessages[0] ?? null,
      unreadCount: unreadByConversation.get(row.id) ?? 0,
    };
  });

  return { conversations, error: null };
}

/**
 * Fetches a single conversation with its listing summary and participants.
 */
export async function fetchConversationDetail(conversationId: string): Promise<{
  conversation: ConversationDetail | null;
  notFound: boolean;
  error: string | null;
}> {
  if (!isValidUuid(conversationId)) {
    return { conversation: null, notFound: true, error: null };
  }

  if (!isSupabaseConfigured) {
    return { conversation: null, notFound: false, error: null };
  }

  const { data, error } = await supabase
    .from('conversations')
    .select(
      `
        *,
        listing:listings!conversations_listing_id_fkey(
          id,
          title,
          type,
          kind,
          category,
          status,
          expires_at,
          image_urls
        ),
        poster:profiles!conversations_poster_id_fkey(
          id,
          display_name,
          account_type,
          is_verified,
          avatar_url
        ),
        inquirer:profiles!conversations_inquirer_id_fkey(
          id,
          display_name,
          account_type,
          is_verified,
          avatar_url
        )
      `,
    )
    .eq('id', conversationId)
    .maybeSingle();

  if (error) {
    return { conversation: null, notFound: false, error: error.message };
  }

  if (!data) {
    return { conversation: null, notFound: true, error: null };
  }

  const row = data as unknown as RawConversationWithRelations;
  return {
    conversation: {
      id: row.id,
      listing_id: row.listing_id,
      poster_id: row.poster_id,
      inquirer_id: row.inquirer_id,
      last_message_at: row.last_message_at,
      created_at: row.created_at,
      updated_at: row.updated_at,
      listing: normalizeSingleRelation(row.listing),
      poster: normalizeSingleRelation(row.poster),
      inquirer: normalizeSingleRelation(row.inquirer),
    },
    notFound: false,
    error: null,
  };
}

interface RawDraftListing {
  id: string;
  user_id: string;
  title: string;
  type: ListingType;
  kind: ListingKind;
  category: ListingCategory;
  status: ListingStatus;
  expires_at: string;
  image_urls: string[];
  poster: ConversationParticipant | ConversationParticipant[] | null;
}

/**
 * Fetches listing summary + poster profile for draft mode (`/messages/new?listing=...`).
 */
export async function fetchDraftListingContext(listingId: string): Promise<{
  draft: DraftListingContext | null;
  notFound: boolean;
  error: string | null;
}> {
  if (!isValidUuid(listingId)) {
    return { draft: null, notFound: true, error: null };
  }

  if (!isSupabaseConfigured) {
    return { draft: null, notFound: false, error: null };
  }

  const { data, error } = await supabase
    .from('listings')
    .select(
      `
        id,
        user_id,
        title,
        type,
        kind,
        category,
        status,
        expires_at,
        image_urls,
        poster:profiles!listings_user_id_fkey(
          id,
          display_name,
          account_type,
          is_verified,
          avatar_url
        )
      `,
    )
    .eq('id', listingId)
    .maybeSingle();

  if (error) {
    return { draft: null, notFound: false, error: error.message };
  }

  if (!data) {
    return { draft: null, notFound: true, error: null };
  }

  const row = data as unknown as RawDraftListing;
  return {
    draft: {
      listing: {
        id: row.id,
        user_id: row.user_id,
        title: row.title,
        type: row.type,
        kind: row.kind,
        category: row.category,
        status: row.status,
        expires_at: row.expires_at,
        image_urls: row.image_urls ?? [],
      },
      poster: normalizeSingleRelation(row.poster),
    },
    notFound: false,
    error: null,
  };
}

/**
 * Fetches messages for a conversation ordered chronologically (`created_at asc`).
 */
export async function fetchMessages(conversationId: string): Promise<{
  messages: Message[];
  error: string | null;
}> {
  if (!isSupabaseConfigured || !isValidUuid(conversationId)) {
    return { messages: [], error: null };
  }

  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });

  if (error) {
    return { messages: [], error: error.message };
  }

  return { messages: data ?? [], error: null };
}

/**
 * Sends a message in an existing conversation.
 */
export async function sendMessage(
  conversationId: string,
  senderId: string,
  body: string,
): Promise<{ message: Message | null; error: string | null; errorCode?: string }> {
  if (!isSupabaseConfigured) {
    return { message: null, error: 'Supabase is not configured' };
  }

  const trimmed = body.trim();
  if (!trimmed || trimmed.length > MAX_MESSAGE_LENGTH) {
    return { message: null, error: 'Invalid message length' };
  }

  const { data, error } = await supabase
    .from('messages')
    .insert({
      conversation_id: conversationId,
      sender_id: senderId,
      body: trimmed,
    })
    .select('*')
    .single();

  if (error || !data) {
    return {
      message: null,
      error: error?.message ?? 'Failed to send message',
      errorCode: error?.code,
    };
  }

  return { message: data, error: null };
}

/**
 * Creates (or reuses) a conversation for `(listingId, inquirerId)` and sends the
 * first message. Uses select-first, then insert, and falls back to select on
 * PostgreSQL unique violation (`23505`) because `conversations` has no UPDATE RLS policy.
 */
export async function startConversationAndSendMessage(params: {
  listingId: string;
  posterId: string;
  inquirerId: string;
  body: string;
}): Promise<{
  conversationId: string | null;
  message: Message | null;
  error: string | null;
  errorCode?: string;
}> {
  if (!isSupabaseConfigured) {
    return {
      conversationId: null,
      message: null,
      error: 'Supabase is not configured',
    };
  }

  const trimmed = params.body.trim();
  if (!trimmed || trimmed.length > MAX_MESSAGE_LENGTH) {
    return {
      conversationId: null,
      message: null,
      error: 'Invalid message length',
    };
  }

  // 1. Select existing conversation first
  const existing = await findExistingConversation(params.listingId, params.inquirerId);
  if (existing.error) {
    return {
      conversationId: null,
      message: null,
      error: existing.error,
    };
  }

  let conversationId = existing.conversationId;

  // 2. Insert if not found (handle 23505 race condition by re-selecting)
  if (!conversationId) {
    const { data: created, error: insertError } = await supabase
      .from('conversations')
      .insert({
        listing_id: params.listingId,
        poster_id: params.posterId,
        inquirer_id: params.inquirerId,
      })
      .select('id')
      .single();

    if (insertError) {
      if (insertError.code === '23505') {
        const retryExisting = await findExistingConversation(
          params.listingId,
          params.inquirerId,
        );
        if (retryExisting.conversationId) {
          conversationId = retryExisting.conversationId;
        } else {
          return {
            conversationId: null,
            message: null,
            error: retryExisting.error ?? insertError.message,
            errorCode: insertError.code,
          };
        }
      } else {
        return {
          conversationId: null,
          message: null,
          error: insertError.message,
          errorCode: insertError.code,
        };
      }
    } else if (created) {
      conversationId = created.id;
    }
  }

  if (!conversationId) {
    return {
      conversationId: null,
      message: null,
      error: 'Could not initialize conversation',
    };
  }

  // 3. Insert the first message
  const sent = await sendMessage(conversationId, params.inquirerId, trimmed);
  if (sent.error || !sent.message) {
    return {
      conversationId,
      message: null,
      error: sent.error ?? 'Failed to send message',
      errorCode: sent.errorCode,
    };
  }

  return {
    conversationId,
    message: sent.message,
    error: null,
  };
}

/**
 * Marks all incoming unread messages in a conversation as read via the
 * `mark_conversation_read` SECURITY DEFINER RPC.
 */
export async function markConversationRead(
  conversationId: string,
): Promise<{ updatedCount: number; error: string | null }> {
  if (!isSupabaseConfigured || !isValidUuid(conversationId)) {
    return { updatedCount: 0, error: null };
  }

  const { data, error } = await supabase.rpc('mark_conversation_read', {
    p_conversation_id: conversationId,
  });

  if (error) {
    return { updatedCount: 0, error: error.message };
  }

  return { updatedCount: typeof data === 'number' ? data : 0, error: null };
}

/**
 * Counts total unread incoming messages across all conversations visible to
 * the authenticated user (enforced via RLS).
 */
export async function fetchTotalUnreadCount(userId: string): Promise<number> {
  if (!isSupabaseConfigured || !isValidUuid(userId)) {
    return 0;
  }

  const { count, error } = await supabase
    .from('messages')
    .select('id', { count: 'exact', head: true })
    .neq('sender_id', userId)
    .is('read_at', null);

  if (error || typeof count !== 'number') {
    return 0;
  }

  return count;
}
