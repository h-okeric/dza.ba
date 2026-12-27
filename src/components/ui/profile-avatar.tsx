import * as React from 'react';
import { Building2, User } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ProfileAvatarProps {
  src: string | null | undefined;
  alt: string;
  isOrganization?: boolean;
  className?: string;
  iconClassName?: string;
  /** Render only the fallback icon without a circular frame (e.g. compact header button). */
  bareFallback?: boolean;
}

/**
 * Renders a user/organization profile photo with automatic `onError` fallback
 * to an icon placeholder so a deleted or unreachable Storage URL never renders
 * as a broken image.
 */
export function ProfileAvatar({
  src,
  alt,
  isOrganization = false,
  className,
  iconClassName,
  bareFallback = false,
}: ProfileAvatarProps) {
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null);
  const trimmedSrc = src?.trim() || null;
  const showImage = Boolean(trimmedSrc && failedSrc !== trimmedSrc);

  if (showImage && trimmedSrc) {
    return (
      <img
        src={trimmedSrc}
        alt={alt}
        onError={() => setFailedSrc(trimmedSrc)}
        className={cn('shrink-0 rounded-full object-cover', className)}
      />
    );
  }

  if (bareFallback) {
    return isOrganization ? (
      <Building2 className={cn('size-4 shrink-0', iconClassName)} aria-hidden="true" />
    ) : (
      <User className={cn('size-4 shrink-0', iconClassName)} aria-hidden="true" />
    );
  }

  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full border border-border bg-secondary text-secondary-foreground',
        className,
      )}
    >
      {isOrganization ? (
        <Building2 className={cn('size-5', iconClassName)} aria-hidden="true" />
      ) : (
        <User className={cn('size-5', iconClassName)} aria-hidden="true" />
      )}
    </span>
  );
}
