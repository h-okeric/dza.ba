import type { ListingStatus } from '@/types/database';

/**
 * Editorial badge classes for verified organizations (Warm Stone surface + crisp border)
 * — WCAG AA compliant in both Light and Dark mode.
 */
export const VERIFIED_ORG_BADGE_CLASSES =
  'border-border bg-secondary text-foreground';

/**
 * High-contrast Harvest Ochre badge classes for unverified organizations
 * (WCAG AA compliant in both Light and Dark mode).
 */
export const UNVERIFIED_ORG_BADGE_CLASSES =
  'border-need-border bg-need-bg text-need-foreground';

/**
 * High-contrast, scannable editorial badge classes for listing lifecycle statuses
 * harmonized with Limestone, Copper, River Slate, and Harvest Ochre
 * (WCAG AA compliant in both Light and Dark mode).
 */
export function getListingStatusBadgeClasses(status: ListingStatus): string {
  switch (status) {
    case 'active':
      return 'border-offer-border bg-offer-bg text-offer-foreground';
    case 'reserved':
      return 'border-need-border bg-need-bg text-need-foreground';
    case 'fulfilled':
      return 'border-border bg-secondary text-muted-foreground';
    case 'expired':
      return 'border-destructive/40 bg-destructive/10 text-destructive';
  }
}
