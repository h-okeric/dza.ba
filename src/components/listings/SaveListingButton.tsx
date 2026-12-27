import * as React from 'react';
import { Bookmark } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { useSavedListings } from '@/hooks/useSavedListings';
import { canSaveListing } from '@/lib/saved-listings';
import { isSupabaseConfigured } from '@/lib/supabase';
import { cn } from '@/lib/utils';
import type { Listing } from '@/types/database';

export interface SaveListingButtonProps {
  listing: Pick<Listing, 'id' | 'status' | 'expires_at'>;
  variant?: 'icon' | 'button';
  className?: string;
  onToggleSuccess?: (listingId: string, nextSaved: boolean) => void;
}

export function SaveListingButton({
  listing,
  variant = 'icon',
  className,
  onToggleSuccess,
}: SaveListingButtonProps) {
  const { t } = useTranslation('listings');
  const { user } = useAuth();
  const { isSaved, toggleSave } = useSavedListings();
  const navigate = useNavigate();
  const location = useLocation();
  const [isToggling, setIsToggling] = React.useState(false);

  const saved = isSaved(listing.id);
  const saveable = canSaveListing(listing);

  // DB RLS only allows INSERT on active/reserved non-expired listings;
  // hide when not saveable unless already saved (so the user can still unsave).
  if (!saveable && !saved) {
    return null;
  }

  const label = saved ? t('card.unsaveListing') : t('card.saveListing');

  const handleClick = async (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();

    if (!user) {
      navigate('/login', { state: { from: location } });
      return;
    }

    if (!isSupabaseConfigured || isToggling) {
      return;
    }

    const nextSaved = !saved;
    setIsToggling(true);
    try {
      const ok = await toggleSave(listing.id);
      if (ok && onToggleSuccess) {
        onToggleSuccess(listing.id, nextSaved);
      }
    } finally {
      setIsToggling(false);
    }
  };

  if (variant === 'button') {
    return (
      <Button
        type="button"
        variant={saved ? 'secondary' : 'outline'}
        size="sm"
        onClick={(e) => void handleClick(e)}
        disabled={isToggling}
        aria-pressed={saved}
        aria-label={label}
        className={cn(
          'min-h-11 shrink-0 gap-1.5 sm:min-h-9',
          saved &&
            'border-primary bg-primary/10 text-primary-hover hover:bg-primary/15 dark:text-primary',
          className,
        )}
      >
        <Bookmark
          className={cn('size-4 shrink-0', saved && 'fill-current')}
          aria-hidden="true"
        />
        <span>{saved ? t('card.saved') : t('card.save')}</span>
      </Button>
    );
  }

  return (
    <button
      type="button"
      onClick={(e) => void handleClick(e)}
      disabled={isToggling}
      aria-pressed={saved}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex size-10 items-center justify-center rounded-[4px] border transition-colors duration-150 ease-out cursor-pointer',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        'disabled:pointer-events-none disabled:opacity-60',
        saved
          ? 'border-primary bg-primary text-primary-foreground hover:border-primary-hover hover:bg-primary-hover'
          : 'border-border bg-card text-foreground hover:border-outline-hover hover:bg-secondary hover:text-primary',
        className,
      )}
    >
      <Bookmark
        className={cn('size-4', saved && 'fill-current')}
        aria-hidden="true"
      />
    </button>
  );
}
