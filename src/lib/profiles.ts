import {
  formatMailtoHref,
  formatPhoneNumberDisplay,
  formatTelHref,
  formatViberHref,
  formatWhatsAppHref,
  type DirectContactLink,
} from '@/lib/contact-links';
import { isValidUuid } from '@/lib/listing-detail';
import type { FeedListing, FeedListingProfile } from '@/lib/listings-feed';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { Listing, Profile, ProfileContacts } from '@/types/database';

export const AVATARS_BUCKET = 'avatars';

const AVATAR_PUBLIC_OBJECT_PREFIX = `/storage/v1/object/public/${AVATARS_BUCKET}/`;

/**
 * Safely extracts the storage object path inside the `avatars` bucket from a
 * Supabase public Storage URL. Validates origin against `VITE_SUPABASE_URL`
 * and rejects invalid URLs, empty paths, and path traversal segments (`..`).
 */
export function extractAvatarStoragePath(publicUrl: string): string | null {
  if (!publicUrl || typeof publicUrl !== 'string') {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(publicUrl);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const configuredSupabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  if (configuredSupabaseUrl) {
    try {
      const expectedOrigin = new URL(configuredSupabaseUrl).origin;
      if (parsed.origin !== expectedOrigin) {
        return null;
      }
    } catch {
      // Ignore invalid env URL here; fallback to pathname validation
    }
  }

  const prefixIndex = parsed.pathname.indexOf(AVATAR_PUBLIC_OBJECT_PREFIX);
  if (prefixIndex === -1) {
    return null;
  }

  const rawPath = parsed.pathname.slice(prefixIndex + AVATAR_PUBLIC_OBJECT_PREFIX.length);
  if (!rawPath) {
    return null;
  }

  const rawSegments = rawPath.split('/');
  const decodedSegments: string[] = [];

  for (const segment of rawSegments) {
    if (!segment) {
      return null;
    }

    let decoded: string;
    try {
      decoded = decodeURIComponent(segment);
    } catch {
      return null;
    }

    if (
      !decoded ||
      decoded === '.' ||
      decoded === '..' ||
      decoded.includes('/') ||
      decoded.includes('\\')
    ) {
      return null;
    }

    decodedSegments.push(decoded);
  }

  if (decodedSegments.length === 0) {
    return null;
  }

  return decodedSegments.join('/');
}

/**
 * Uploads a compressed avatar/logo image to `avatars/{userId}/{uuid}.{ext}`
 * and returns both its storage path and public URL.
 */
export async function uploadAvatarImage(
  userId: string,
  file: File,
  mimeType: 'image/webp' | 'image/jpeg',
): Promise<{ path: string; publicUrl: string }> {
  const ext = mimeType === 'image/webp' ? 'webp' : 'jpg';
  const objectPath = `${userId}/${crypto.randomUUID()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(AVATARS_BUCKET)
    .upload(objectPath, file, {
      contentType: mimeType,
      upsert: false,
    });

  if (uploadError) {
    throw uploadError;
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(AVATARS_BUCKET).getPublicUrl(objectPath);

  return { path: objectPath, publicUrl };
}

/**
 * Best-effort removal of raw object paths in the `avatars` bucket.
 */
export async function removeAvatarPaths(paths: string[]): Promise<void> {
  if (!isSupabaseConfigured || paths.length === 0) {
    return;
  }

  const uniquePaths = Array.from(new Set(paths.filter(Boolean)));
  if (uniquePaths.length === 0) {
    return;
  }

  try {
    await supabase.storage.from(AVATARS_BUCKET).remove(uniquePaths);
  } catch {
    // Best-effort cleanup
  }
}

/**
 * Extracts a validated `avatars` storage path from a public URL and removes it.
 */
export async function removeAvatarFromStorage(
  publicUrl: string | null | undefined,
): Promise<void> {
  if (!publicUrl || !isSupabaseConfigured) {
    return;
  }

  const path = extractAvatarStoragePath(publicUrl);
  if (!path) {
    return;
  }

  await removeAvatarPaths([path]);
}

export interface FetchPublicProfileResult {
  profile: Profile | null;
  listings: FeedListing[];
  fulfilledCount: number;
  notFound: boolean;
  error: string | null;
}

type RawProfileListing = Listing & {
  profiles: FeedListingProfile | FeedListingProfile[] | null;
};

function normalizeProfileJoin(
  profiles: FeedListingProfile | FeedListingProfile[] | null,
): FeedListingProfile | null {
  if (!profiles) {
    return null;
  }
  return Array.isArray(profiles) ? (profiles[0] ?? null) : profiles;
}

/**
 * Fetches a public profile, its active/reserved non-expired listings, and its
 * fulfilled exchange count. Strictly excludes `profile_contacts` so guest
 * privacy boundaries are preserved.
 */
export async function fetchPublicProfile(
  profileId: string | undefined,
): Promise<FetchPublicProfileResult> {
  if (!isValidUuid(profileId)) {
    return {
      profile: null,
      listings: [],
      fulfilledCount: 0,
      notFound: true,
      error: null,
    };
  }

  if (!isSupabaseConfigured) {
    return {
      profile: null,
      listings: [],
      fulfilledCount: 0,
      notFound: false,
      error: null,
    };
  }

  const nowIso = new Date().toISOString();

  const [profileRes, listingsRes, fulfilledRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', profileId).maybeSingle(),
    supabase
      .from('listings')
      .select(
        '*, profiles!listings_user_id_fkey(id, display_name, account_type, is_verified, avatar_url)',
      )
      .eq('user_id', profileId)
      .in('status', ['active', 'reserved'])
      .gt('expires_at', nowIso)
      .order('created_at', { ascending: false }),
    supabase
      .from('listings')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', profileId)
      .eq('status', 'fulfilled'),
  ]);

  if (profileRes.error) {
    return {
      profile: null,
      listings: [],
      fulfilledCount: 0,
      notFound: false,
      error: profileRes.error.message,
    };
  }

  if (!profileRes.data) {
    return {
      profile: null,
      listings: [],
      fulfilledCount: 0,
      notFound: true,
      error: null,
    };
  }

  const rawListings = (listingsRes.data ?? []) as unknown as RawProfileListing[];
  const listings: FeedListing[] = rawListings.map((row) => ({
    ...row,
    profiles: normalizeProfileJoin(row.profiles),
  }));

  return {
    profile: profileRes.data,
    listings,
    fulfilledCount: fulfilledRes.error ? 0 : (fulfilledRes.count ?? 0),
    notFound: false,
    error: null,
  };
}

/**
 * Fetches all listings owned by the authenticated user (including expired & fulfilled)
 * ordered by most recently created.
 */
export async function fetchMyListings(
  userId: string,
): Promise<{ listings: Listing[]; error: string | null }> {
  if (!isSupabaseConfigured || !isValidUuid(userId)) {
    return { listings: [], error: null };
  }

  const { data, error } = await supabase
    .from('listings')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    return { listings: [], error: error.message };
  }

  return { listings: data ?? [], error: null };
}

/**
 * Builds sanitized direct contact links for a user's/organization's public profile.
 * Must only be used with `profile_contacts` fetched by an authenticated viewer.
 */
export function buildProfileContactLinks(
  contacts: ProfileContacts | null,
): DirectContactLink[] {
  if (!contacts) {
    return [];
  }

  const links: DirectContactLink[] = [];

  if (contacts.phone) {
    const href = formatTelHref(contacts.phone);
    if (href) {
      links.push({
        channel: 'phone',
        href,
        displayValue: formatPhoneNumberDisplay(contacts.phone),
        isExternalHttp: false,
      });
    }
  }

  if (contacts.whatsapp) {
    const href = formatWhatsAppHref(contacts.whatsapp);
    if (href) {
      links.push({
        channel: 'whatsapp',
        href,
        displayValue: formatPhoneNumberDisplay(contacts.whatsapp),
        isExternalHttp: true,
      });
    }
  }

  if (contacts.viber) {
    const href = formatViberHref(contacts.viber);
    if (href) {
      links.push({
        channel: 'viber',
        href,
        displayValue: formatPhoneNumberDisplay(contacts.viber),
        isExternalHttp: false,
      });
    }
  }

  if (contacts.contact_email) {
    const href = formatMailtoHref(contacts.contact_email);
    if (href) {
      links.push({
        channel: 'email',
        href,
        displayValue: contacts.contact_email.trim(),
        isExternalHttp: false,
      });
    }
  }

  return links;
}
