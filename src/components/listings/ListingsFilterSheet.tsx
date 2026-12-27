import { useEffect, useId, useRef } from 'react';
import { RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ListingsFilterControls } from '@/components/listings/ListingsFilterControls';
import { Button } from '@/components/ui/button';
import type { ListingsFeedFilters } from '@/lib/listings-feed';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

interface ListingsFilterSheetProps {
  open: boolean;
  onClose: () => void;
  filters: ListingsFeedFilters;
  onUpdateFilters: (patch: Partial<Omit<ListingsFeedFilters, 'page'>>) => void;
  onClearAll: () => void;
  hasActiveFilters: boolean;
  totalCount: number;
  isLoading: boolean;
}

export function ListingsFilterSheet({
  open,
  onClose,
  filters,
  onUpdateFilters,
  onClearAll,
  hasActiveFilters,
  totalCount,
  isLoading,
}: ListingsFilterSheetProps) {
  const { t } = useTranslation(['listings', 'common']);
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) {
      return;
    }

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Focus the close button for accessible keyboard entry
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key === 'Tab' && panelRef.current) {
        const focusables = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) {
          event.preventDefault();
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (event.shiftKey) {
          if (!active || active === first || !panelRef.current.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (!active || active === last || !panelRef.current.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    const desktopMediaQuery = window.matchMedia('(min-width: 1024px)');
    const handleViewportChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        onCloseRef.current();
      }
    };

    if (desktopMediaQuery.matches) {
      onCloseRef.current();
    } else {
      desktopMediaQuery.addEventListener('change', handleViewportChange);
    }

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      desktopMediaQuery.removeEventListener('change', handleViewportChange);
      document.body.style.overflow = previousOverflow;
      previousFocusRef.current?.focus();
    };
  }, [open]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-foreground/40 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-over panel */}
      <div
        ref={panelRef}
        className="relative z-10 flex h-full w-full max-w-sm flex-col bg-background shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-4 py-3.5">
          <div className="flex items-center gap-2">
            <SlidersHorizontal
              className="size-4 text-primary"
              aria-hidden="true"
            />
            <h2
              id={titleId}
              className="text-base font-semibold tracking-tight text-foreground"
            >
              {t('listings:filters.sheetTitle')}
            </h2>
          </div>
          <Button
            ref={closeButtonRef}
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label={t('listings:filters.closeSheet')}
            className="min-h-11 min-w-11 sm:min-h-9 sm:min-w-9"
          >
            <X aria-hidden="true" />
          </Button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-4 py-5">
          <ListingsFilterControls
            filters={filters}
            onUpdateFilters={onUpdateFilters}
            onClearAll={onClearAll}
            hasActiveFilters={hasActiveFilters}
            idPrefix="sheet"
            showClearButton={false}
          />
        </div>

        {/* Sticky bottom action bar */}
        <div className="flex items-center gap-3 border-t border-border bg-background px-4 pt-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))]">
          <Button
            type="button"
            variant="outline"
            onClick={onClearAll}
            disabled={!hasActiveFilters}
            className="min-h-11 shrink-0 sm:min-h-9"
          >
            <RotateCcw aria-hidden="true" />
            <span>{t('listings:filters.clearAll')}</span>
          </Button>
          <Button
            type="button"
            onClick={onClose}
            className="min-h-11 flex-1 sm:min-h-9"
          >
            {isLoading
              ? t('listings:filters.loadingResults')
              : t('listings:filters.showResults', { count: totalCount })}
          </Button>
        </div>
      </div>
    </div>
  );
}
