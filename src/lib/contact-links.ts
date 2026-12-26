import type { Listing, ProfileContacts } from '@/types/database';

export type DirectContactChannel = 'phone' | 'whatsapp' | 'viber' | 'email';

export interface DirectContactLink {
  channel: DirectContactChannel;
  href: string;
  displayValue: string;
  isExternalHttp: boolean;
}

const MIN_PHONE_DIGITS = 6;
const SIMPLE_EMAIL_PATTERN = /^[^\s@?&#<>'"\\]+@[^\s@?&#<>'"\\]+\.[^\s@?&#<>'"\\]+$/;

/**
 * Strips non-digit characters and normalizes local Bosnia & Herzegovina
 * numbers (e.g., `061 123 456` -> `38761123456`) and `00`-prefixed
 * international numbers (e.g., `0038761123456` -> `38761123456`).
 */
export function normalizeInternationalDigits(raw: string | null | undefined): string | null {
  if (!raw) {
    return null;
  }

  let digits = raw.replace(/\D/g, '');
  if (!digits) {
    return null;
  }

  if (digits.startsWith('00') && digits.length > 2) {
    digits = digits.slice(2);
  } else if (digits.startsWith('0') && digits.length >= 8) {
    digits = `387${digits.slice(1)}`;
  }

  if (digits.length < MIN_PHONE_DIGITS) {
    return null;
  }

  return digits;
}

/**
 * Formats a safe `tel:` href from a raw phone string.
 */
export function formatTelHref(raw: string | null | undefined): string | null {
  if (!raw) {
    return null;
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }

  const hasLeadingPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < MIN_PHONE_DIGITS) {
    return null;
  }

  return `tel:${hasLeadingPlus ? '+' : ''}${digits}`;
}

/**
 * Formats a safe `https://wa.me/<digits>` link with BiH local normalization.
 */
export function formatWhatsAppHref(raw: string | null | undefined): string | null {
  const digits = normalizeInternationalDigits(raw);
  if (!digits) {
    return null;
  }
  return `https://wa.me/${digits}`;
}

/**
 * Formats a safe `viber://chat?number=%2B<digits>` link with BiH local normalization.
 */
export function formatViberHref(raw: string | null | undefined): string | null {
  const digits = normalizeInternationalDigits(raw);
  if (!digits) {
    return null;
  }
  return `viber://chat?number=%2B${digits}`;
}

/**
 * Formats a safe `mailto:` link for a valid email address.
 */
export function formatMailtoHref(raw: string | null | undefined): string | null {
  if (!raw) {
    return null;
  }

  const trimmed = raw.trim();
  if (!trimmed || !SIMPLE_EMAIL_PATTERN.test(trimmed)) {
    return null;
  }

  return `mailto:${trimmed}`;
}

/**
 * Builds the list of direct contact links that are BOTH enabled on the listing
 * (`share_*`) AND present/valid on the poster's `profile_contacts` record.
 */
export function buildDirectContactLinks(
  listing: Pick<
    Listing,
    'share_phone' | 'share_whatsapp' | 'share_viber' | 'share_email'
  >,
  contacts: ProfileContacts | null,
): DirectContactLink[] {
  if (!contacts) {
    return [];
  }

  const links: DirectContactLink[] = [];

  if (listing.share_phone && contacts.phone) {
    const href = formatTelHref(contacts.phone);
    if (href) {
      links.push({
        channel: 'phone',
        href,
        displayValue: contacts.phone.trim(),
        isExternalHttp: false,
      });
    }
  }

  if (listing.share_whatsapp && contacts.whatsapp) {
    const href = formatWhatsAppHref(contacts.whatsapp);
    if (href) {
      links.push({
        channel: 'whatsapp',
        href,
        displayValue: contacts.whatsapp.trim(),
        isExternalHttp: true,
      });
    }
  }

  if (listing.share_viber && contacts.viber) {
    const href = formatViberHref(contacts.viber);
    if (href) {
      links.push({
        channel: 'viber',
        href,
        displayValue: contacts.viber.trim(),
        isExternalHttp: false,
      });
    }
  }

  if (listing.share_email && contacts.contact_email) {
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
