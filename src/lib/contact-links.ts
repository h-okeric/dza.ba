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
 * Formats a Bosnia & Herzegovina or international phone number into a clean,
 * standardized display string (e.g., `061123456` or `+38761123456` -> `+387 61 123 456`,
 * `0611234567` -> `+387 61 123 4567`, while preserving non-BiH `+...` numbers cleanly).
 */
export function formatPhoneNumberDisplay(raw: string | null | undefined): string {
  if (!raw) {
    return '';
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return '';
  }

  const digitsOnly = trimmed.replace(/\D/g, '');
  if (digitsOnly.length < MIN_PHONE_DIGITS) {
    return trimmed;
  }

  let internationalDigits: string | null = null;
  if (trimmed.startsWith('+')) {
    internationalDigits = digitsOnly;
  } else if (digitsOnly.startsWith('00') && digitsOnly.length > 2) {
    internationalDigits = digitsOnly.slice(2);
  } else if (digitsOnly.startsWith('0') && digitsOnly.length >= 8 && digitsOnly.length <= 10) {
    internationalDigits = `387${digitsOnly.slice(1)}`;
  } else if (digitsOnly.startsWith('387') && digitsOnly.length >= 11 && digitsOnly.length <= 12) {
    internationalDigits = digitsOnly;
  }

  if (!internationalDigits) {
    return trimmed.replace(/\s+/g, ' ');
  }

  // Bosnia & Herzegovina (+387)
  if (internationalDigits.startsWith('387')) {
    const subscriber = internationalDigits.slice(3);
    if (subscriber.length === 8) {
      return `+387 ${subscriber.slice(0, 2)} ${subscriber.slice(2, 5)} ${subscriber.slice(5)}`;
    }
    if (subscriber.length === 9) {
      return `+387 ${subscriber.slice(0, 2)} ${subscriber.slice(2, 5)} ${subscriber.slice(5)}`;
    }
    if (subscriber.length >= 6) {
      return `+387 ${subscriber.slice(0, 2)} ${subscriber.slice(2)}`;
    }
    return `+387 ${subscriber}`.trim();
  }

  // Non-BiH international number: preserve leading `+` and clean spacing
  if (trimmed.startsWith('+') && /[\s-]/.test(trimmed)) {
    const cleaned = trimmed.replace(/[^\d+\s-]/g, '').replace(/[\s-]+/g, ' ').trim();
    if (cleaned.startsWith('+')) {
      return cleaned;
    }
  }

  // Group compact non-BiH international digits cleanly
  if (internationalDigits.length >= 8 && internationalDigits.length <= 15) {
    const countryLen =
      internationalDigits.startsWith('1') || internationalDigits.startsWith('7') ? 1 : 2;
    const country = internationalDigits.slice(0, countryLen);
    const rest = internationalDigits.slice(countryLen);
    const groups = rest.match(/.{1,3}/g) ?? [rest];
    if (groups.length > 1 && groups[groups.length - 1].length === 1) {
      const last = groups.pop()!;
      groups[groups.length - 1] += last;
    }
    return `+${country} ${groups.join(' ')}`;
  }

  return `+${internationalDigits}`;
}

/**
 * Normalizes a phone input string (e.g., on blur or form submit) into the
 * standardized display format. Returns an empty string for blank input.
 */
export function normalizePhoneInput(raw: string): string {
  return formatPhoneNumberDisplay(raw);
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
        displayValue: formatPhoneNumberDisplay(contacts.phone),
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
        displayValue: formatPhoneNumberDisplay(contacts.whatsapp),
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
        displayValue: formatPhoneNumberDisplay(contacts.viber),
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
