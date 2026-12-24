import type { TFunction } from 'i18next';

const MINUTE_SECONDS = 60;
const HOUR_SECONDS = 3600;
const DAY_SECONDS = 86400;
const WEEK_SECONDS = 604800;
const MONTH_SECONDS = 2592000;
const YEAR_SECONDS = 31536000;

type RelativeUnit = 'minute' | 'hour' | 'day' | 'week' | 'month' | 'year';

function formatWithIntl(
  value: number,
  unit: RelativeUnit,
  locale: string,
): string | null {
  if (typeof Intl === 'undefined' || typeof Intl.RelativeTimeFormat !== 'function') {
    return null;
  }

  try {
    const rtf = new Intl.RelativeTimeFormat(locale, {
      numeric: 'auto',
      style: 'short',
    });
    return rtf.format(-value, unit);
  } catch {
    return null;
  }
}

/**
 * Formats an ISO timestamp into a concise, localized relative time string
 * (e.g., "Just now", "2 hr. ago", "prije 3 d.") using Intl.RelativeTimeFormat
 * with a safe i18n fallback.
 */
export function formatRelativeTime(
  isoDate: string,
  language: string,
  t: TFunction,
): string {
  const timestamp = Date.parse(isoDate);
  if (Number.isNaN(timestamp)) {
    return '';
  }

  const diffSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));

  if (diffSeconds < MINUTE_SECONDS) {
    return t('listings:time.justNow');
  }

  const locale = language.startsWith('bs') ? 'bs' : 'en';

  let value: number;
  let unit: RelativeUnit;
  let fallbackKey: string;

  if (diffSeconds < HOUR_SECONDS) {
    value = Math.floor(diffSeconds / MINUTE_SECONDS);
    unit = 'minute';
    fallbackKey = 'listings:time.minutesAgo';
  } else if (diffSeconds < DAY_SECONDS) {
    value = Math.floor(diffSeconds / HOUR_SECONDS);
    unit = 'hour';
    fallbackKey = 'listings:time.hoursAgo';
  } else if (diffSeconds < WEEK_SECONDS) {
    value = Math.floor(diffSeconds / DAY_SECONDS);
    unit = 'day';
    fallbackKey = 'listings:time.daysAgo';
  } else if (diffSeconds < MONTH_SECONDS) {
    value = Math.floor(diffSeconds / WEEK_SECONDS);
    unit = 'week';
    fallbackKey = 'listings:time.weeksAgo';
  } else if (diffSeconds < YEAR_SECONDS) {
    value = Math.floor(diffSeconds / MONTH_SECONDS);
    unit = 'month';
    fallbackKey = 'listings:time.monthsAgo';
  } else {
    value = Math.floor(diffSeconds / YEAR_SECONDS);
    unit = 'year';
    fallbackKey = 'listings:time.yearsAgo';
  }

  const intlFormatted = formatWithIntl(value, unit, locale);
  if (intlFormatted) {
    return intlFormatted;
  }

  return t(fallbackKey, { count: value });
}
