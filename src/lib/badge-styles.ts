import type { ListingStatus } from '@/types/database';

/**
 * High-contrast warm amber badge classes for unverified organizations
 * (WCAG AA compliant in both Light and Dark mode).
 */
export const UNVERIFIED_ORG_BADGE_CLASSES =
  'border-amber-500/60 bg-amber-500/15 text-amber-900 dark:border-amber-400/50 dark:bg-amber-400/20 dark:text-amber-200';

/**
 * High-contrast, scannable badge classes for listing lifecycle statuses
 * (WCAG AA compliant in both Light and Dark mode).
 */
export function getListingStatusBadgeClasses(status: ListingStatus): string {
  switch (status) {
    case 'active':
      return 'border-emerald-600/50 bg-emerald-500/15 text-emerald-900 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200';
    case 'reserved':
      return 'border-amber-600/50 bg-amber-500/15 text-amber-900 dark:border-amber-400/50 dark:bg-amber-400/20 dark:text-amber-200';
    case 'fulfilled':
      return 'border-slate-500/50 bg-slate-500/15 text-slate-800 dark:border-slate-400/50 dark:bg-slate-400/20 dark:text-slate-200';
    case 'expired':
      return 'border-red-600/50 bg-red-500/15 text-red-900 dark:border-red-400/50 dark:bg-red-500/20 dark:text-red-200';
  }
}
