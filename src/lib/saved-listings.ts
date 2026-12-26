import { isValidUuid } from '@/lib/listing-detail';
import type { FeedListing, FeedListingProfile } from '@/lib/listings-feed';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { Listing } from '@/types/database';

export interface SavedListingEntry {
  listing_id: string;
  created_at: string;
  listing: FeedListing | null;
}

interface RawSavedListingRow {
  listing_id: string;
  created_at: string;
  listings:
    | (Listing & {
        profiles: FeedListingProfile | FeedListingProfile[] | null;
      })
    | Array<
        Listing & {
          profiles: FeedListingProfile | FeedListingProfile[] | null;
        }
      >
    | null;
}

function normalizeSingle<T>(value: T | T[] | null | undefined): T | null {
  if (!value) {
    return null;
  }
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

/**
 * DB RLS only allows bookmarking (`INSERT` on `saved_listings`) when a listing
 * is `active` or `reserved` and not past its `expires_at` timestamp.
 */
export function canSaveListing(
  listing: Pick<Listing, 'status' | 'expires_at'>,
): boolean {
  if (listing.status !== 'active' && listing.status !== 'reserved') {
    return false;
  }
  const expiresAtMs = Date.parse(listing.expires_at);
  return !Number.isNaN(expiresAtMs) && expiresAtMs > Date.now();
}

/**
 * Fetches the set of listing IDs saved by the authenticated user.
 */
export async function fetchSavedListingIds(userId: string): Promise<Set<string>> {
  if (!isSupabaseConfigured || !isValidUuid(userId)) {
    return new Set();
  }

  const { data, error } = await supabase
    .from('saved_listings')
    .select('listing_id')
    .eq('user_id', userId);

  if (error || !data) {
    return new Set();
  }

  return new Set(data.map((row) => row.listing_id));
}

/**
 * Saves (bookmarks) a listing for the authenticated user.
 * Treats Postgres duplicate key (`23505`) as an idempotent success.
 */
export async function saveListing(
  userId: string,
  listingId: string,
): Promise<{ error: Error | null }> {
  if (!isSupabaseConfigured) {
    return { error: new Error('Supabase is not configured') };
  }

  const { error } = await supabase.from('saved_listings').insert({
    user_id: userId,
    listing_id: listingId,
  });

  if (error) {
    if (error.code === '23505') {
      return { error: null };
    }
    return { error: new Error(error.message) };
  }

  return { error: null };
}

/**
 * Removes a saved listing bookmark for the authenticated user.
 */
export async function unsaveListing(
  userId: string,
  listingId: string,
): Promise<{ error: Error | null }> {
  if (!isSupabaseConfigured) {
    return { error: new Error('Supabase is not configured') };
  }

  const { error } = await supabase
    .from('saved_listings')
    .delete()
    .eq('user_id', userId)
    .eq('listing_id', listingId);

  if (error) {
    return { error: new Error(error.message) };
  }

  return { error: null };
}

/**
 * Fetches all saved listings for the user ordered by most recently saved.
 * If a listing has expired or been hidden by RLS, `entry.listing` will be `null`
 * while `entry.listing_id` remains available for cleanup.
 */
export async function fetchSavedListingsWithDetails(
  userId: string,
): Promise<{ items: SavedListingEntry[]; error: string | null }> {
  if (!isSupabaseConfigured || !isValidUuid(userId)) {
    return { items: [], error: null };
  }

  const { data, error } = await supabase
    .from('saved_listings')
    .select(
      'listing_id, created_at, listings(*, profiles!listings_user_id_fkey(id, display_name, account_type, is_verified, avatar_url))',
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    return { items: [], error: error.message };
  }

  const rows = (data ?? []) as unknown as RawSavedListingRow[];
  const items: SavedListingEntry[] = rows.map((row) => {
    const rawListing = normalizeSingle(row.listings);
    if (!rawListing) {
      return {
        listing_id: row.listing_id,
        created_at: row.created_at,
        listing: null,
      };
    }

    return {
      listing_id: row.listing_id,
      created_at: row.created_at,
      listing: {
        ...rawListing,
        profiles: normalizeSingle(rawListing.profiles),
      },
    };
  });

  return { items, error: null };
}
