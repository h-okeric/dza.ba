import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type {
  AccountType,
  Listing,
  ListingStatus,
  OrgType,
} from '@/types/database';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const DAY_MS = 24 * 60 * 60 * 1000;

export interface ListingDetailPoster {
  id: string;
  display_name: string;
  account_type: AccountType;
  is_verified: boolean;
  avatar_url: string | null;
  org_type: OrgType | null;
  bio: string | null;
  website_url: string | null;
  address: string | null;
  created_at: string;
}

export type ListingDetail = Listing & {
  profiles: ListingDetailPoster | null;
};

export interface FetchListingDetailResult {
  listing: ListingDetail | null;
  notFound: boolean;
  error: string | null;
}

export function isValidUuid(id: string | undefined | null): id is string {
  return typeof id === 'string' && UUID_PATTERN.test(id);
}

/**
 * Fetches a single listing joined with its public poster profile.
 * Strictly excludes `profile_contacts` to uphold logged-in privacy boundaries.
 */
export async function fetchListingDetail(
  id: string | undefined,
): Promise<FetchListingDetailResult> {
  if (!isValidUuid(id)) {
    return { listing: null, notFound: true, error: null };
  }

  if (!isSupabaseConfigured) {
    return { listing: null, notFound: false, error: null };
  }

  const { data, error } = await supabase
    .from('listings')
    .select(
      '*, profiles!listings_user_id_fkey(id, display_name, account_type, is_verified, avatar_url, org_type, bio, website_url, address, created_at)',
    )
    .eq('id', id)
    .maybeSingle();

  if (error) {
    return { listing: null, notFound: false, error: error.message };
  }

  if (!data) {
    return { listing: null, notFound: true, error: null };
  }

  const rawProfiles = (data as unknown as { profiles?: ListingDetailPoster | ListingDetailPoster[] | null }).profiles;
  const normalizedProfile = Array.isArray(rawProfiles)
    ? (rawProfiles[0] ?? null)
    : (rawProfiles ?? null);

  return {
    listing: {
      ...(data as Listing),
      profiles: normalizedProfile,
    },
    notFound: false,
    error: null,
  };
}

/**
 * Returns true if `expires_at` is a valid timestamp in the past (<= now).
 */
export function isExpiresAtInPast(
  listing: Pick<Listing, 'expires_at'>,
): boolean {
  const expiresAtMs = Date.parse(listing.expires_at);
  return !Number.isNaN(expiresAtMs) && expiresAtMs <= Date.now();
}

/**
 * Returns true if the listing is explicitly marked `expired` or is `active`
 * past its `expires_at` timestamp.
 */
export function isEffectivelyExpired(
  listing: Pick<Listing, 'status' | 'expires_at'>,
): boolean {
  if (listing.status === 'expired') {
    return true;
  }

  if (listing.status === 'active' && isExpiresAtInPast(listing)) {
    return true;
  }

  return false;
}

/**
 * Returns true if an active listing is not yet expired but expires within
 * `withinDays` (defaults to 7 days).
 */
export function isExpiringSoon(
  listing: Pick<Listing, 'status' | 'expires_at'>,
  withinDays = 7,
): boolean {
  if (listing.status !== 'active') {
    return false;
  }

  const expiresAtMs = Date.parse(listing.expires_at);
  if (Number.isNaN(expiresAtMs)) {
    return false;
  }

  const remainingMs = expiresAtMs - Date.now();
  return remainingMs > 0 && remainingMs <= withinDays * DAY_MS;
}

/**
 * Owners can renew a listing for another 30 days when it is expired
 * or expiring within 7 days.
 */
export function canRenewListing(
  listing: Pick<Listing, 'status' | 'expires_at'>,
): boolean {
  return (
    isEffectivelyExpired(listing) ||
    isExpiresAtInPast(listing) ||
    isExpiringSoon(listing, 7)
  );
}

export function getEffectiveStatus(
  listing: Pick<Listing, 'status' | 'expires_at'>,
): ListingStatus {
  return isEffectivelyExpired(listing) ? 'expired' : listing.status;
}

/**
 * Validates that an external URL uses `https:` or `http:` before rendering
 * it as an anchor href.
 */
export function getSafeExternalUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) {
    return null;
  }

  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}
