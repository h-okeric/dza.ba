import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export const LISTING_IMAGES_BUCKET = 'listing-images';

const PUBLIC_OBJECT_PREFIX = `/storage/v1/object/public/${LISTING_IMAGES_BUCKET}/`;

/**
 * Safely extracts the storage object path inside the `listing-images` bucket
 * from a Supabase public Storage URL. Rejects invalid URLs, empty paths, and
 * path traversal segments (`..`).
 */
export function extractListingImageStoragePath(publicUrl: string): string | null {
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

  const prefixIndex = parsed.pathname.indexOf(PUBLIC_OBJECT_PREFIX);
  if (prefixIndex === -1) {
    return null;
  }

  const rawPath = parsed.pathname.slice(prefixIndex + PUBLIC_OBJECT_PREFIX.length);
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
 * Deletes raw object paths from the `listing-images` Storage bucket.
 * Best-effort cleanup helper (no-op if empty or Supabase is unconfigured).
 */
export async function removeListingImagePaths(paths: string[]): Promise<void> {
  if (!isSupabaseConfigured || paths.length === 0) {
    return;
  }

  const uniquePaths = Array.from(new Set(paths.filter(Boolean)));
  if (uniquePaths.length === 0) {
    return;
  }

  try {
    await supabase.storage.from(LISTING_IMAGES_BUCKET).remove(uniquePaths);
  } catch {
    // Best-effort cleanup; ignore secondary storage cleanup errors
  }
}

/**
 * Extracts valid `listing-images` Storage paths from an array of public URLs
 * and removes them from Supabase Storage.
 */
export async function removeListingImagesFromStorage(urls: string[]): Promise<void> {
  if (!isSupabaseConfigured || urls.length === 0) {
    return;
  }

  const paths = urls
    .map((url) => extractListingImageStoragePath(url))
    .filter((path): path is string => path !== null);

  await removeListingImagePaths(paths);
}

/**
 * Uploads a single compressed listing photo to Supabase Storage and returns
 * both its storage object path (for rollback cleanup) and its public URL.
 */
export async function uploadListingImage(
  userId: string,
  listingId: string,
  file: File,
  mimeType: 'image/webp' | 'image/jpeg',
): Promise<{ path: string; publicUrl: string }> {
  const ext = mimeType === 'image/webp' ? 'webp' : 'jpg';
  const objectPath = `${userId}/${listingId}/${crypto.randomUUID()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(LISTING_IMAGES_BUCKET)
    .upload(objectPath, file, {
      contentType: mimeType,
      upsert: false,
    });

  if (uploadError) {
    throw uploadError;
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(LISTING_IMAGES_BUCKET).getPublicUrl(objectPath);

  return { path: objectPath, publicUrl };
}
