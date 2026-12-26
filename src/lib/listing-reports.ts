import { isValidUuid } from '@/lib/listing-detail';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { ListingReportReason } from '@/types/database';

export const LISTING_REPORT_REASONS: readonly ListingReportReason[] = [
  'asking_for_money',
  'spam_scam',
  'inappropriate',
  'already_fulfilled',
  'other',
] as const;

export const REPORT_DETAILS_MAX_LENGTH = 500;
export const REPORT_OTHER_MIN_LENGTH = 10;

export interface SubmitListingReportParams {
  listingId: string;
  reporterId: string;
  reason: ListingReportReason;
  details?: string | null;
}

export type SubmitListingReportErrorCode =
  | 'not_configured'
  | 'invalid_input'
  | 'details_too_long'
  | 'details_required_for_other'
  | 'duplicate'
  | 'unknown';

export type SubmitListingReportResult =
  | { ok: true }
  | { ok: false; code: SubmitListingReportErrorCode; message?: string };

/**
 * Checks whether the given user has already submitted a report for a listing.
 * Degrades cleanly to `false` if Supabase is not configured or the query fails.
 */
export async function hasUserReportedListing(
  listingId: string,
  userId: string,
): Promise<boolean> {
  if (!isSupabaseConfigured || !isValidUuid(listingId) || !isValidUuid(userId)) {
    return false;
  }

  try {
    const { data, error } = await supabase
      .from('listing_reports')
      .select('id')
      .eq('listing_id', listingId)
      .eq('reporter_id', userId)
      .maybeSingle();

    if (error) {
      return false;
    }

    return Boolean(data);
  } catch {
    return false;
  }
}

/**
 * Validates and submits a listing report to `public.listing_reports`.
 * Trims details, normalizes empty strings to `null`, enforces length rules,
 * and maps Postgres unique constraint violation (`23505`) to `{ ok: false, code: 'duplicate' }`.
 */
export async function submitListingReport({
  listingId,
  reporterId,
  reason,
  details,
}: SubmitListingReportParams): Promise<SubmitListingReportResult> {
  if (!isSupabaseConfigured) {
    return { ok: false, code: 'not_configured' };
  }

  if (
    !isValidUuid(listingId) ||
    !isValidUuid(reporterId) ||
    !LISTING_REPORT_REASONS.includes(reason)
  ) {
    return { ok: false, code: 'invalid_input' };
  }

  const trimmedDetails = typeof details === 'string' ? details.trim() : '';
  const normalizedDetails = trimmedDetails.length > 0 ? trimmedDetails : null;

  if (normalizedDetails && normalizedDetails.length > REPORT_DETAILS_MAX_LENGTH) {
    return { ok: false, code: 'details_too_long' };
  }

  if (
    reason === 'other' &&
    (!normalizedDetails || normalizedDetails.length < REPORT_OTHER_MIN_LENGTH)
  ) {
    return { ok: false, code: 'details_required_for_other' };
  }

  try {
    const { error } = await supabase.from('listing_reports').insert({
      listing_id: listingId,
      reporter_id: reporterId,
      reason,
      details: normalizedDetails,
    });

    if (error) {
      if (error.code === '23505') {
        return { ok: false, code: 'duplicate' };
      }
      return { ok: false, code: 'unknown', message: error.message };
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      code: 'unknown',
      message: err instanceof Error ? err.message : undefined,
    };
  }
}
