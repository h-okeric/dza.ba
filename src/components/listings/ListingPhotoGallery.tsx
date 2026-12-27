import * as React from 'react';
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ListingCategoryIcon } from '@/components/listings/ListingCategoryIcon';
import { cn } from '@/lib/utils';
import type { ListingCategory, ListingType } from '@/types/database';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

interface ListingPhotoGalleryProps {
  images: string[];
  title: string;
  type: ListingType;
  category: ListingCategory;
}

export function ListingPhotoGallery({
  images,
  title,
  category,
}: ListingPhotoGalleryProps) {
  const { t } = useTranslation('listings');
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [lightboxOpen, setLightboxOpen] = React.useState(false);

  const lightboxDialogRef = React.useRef<HTMLDivElement | null>(null);
  const lightboxCloseBtnRef = React.useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = React.useRef<HTMLElement | null>(null);

  const total = images.length;
  const safeIndex = total > 0 ? Math.min(activeIndex, total - 1) : 0;
  const categoryLabel = t(`categories.${category}`);

  const goPrevious = React.useCallback(() => {
    if (total <= 1) {
      return;
    }
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  const goNext = React.useCallback(() => {
    if (total <= 1) {
      return;
    }
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  // Lightbox keyboard handling, focus trap, scroll lock, and focus restoration
  React.useEffect(() => {
    if (!lightboxOpen) {
      return;
    }

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    lightboxCloseBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setLightboxOpen(false);
        return;
      }

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goPrevious();
        return;
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        goNext();
        return;
      }

      if (event.key === 'Tab' && lightboxDialogRef.current) {
        const focusables = Array.from(
          lightboxDialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) {
          event.preventDefault();
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (event.shiftKey) {
          if (!active || active === first || !lightboxDialogRef.current.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (!active || active === last || !lightboxDialogRef.current.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocusRef.current?.focus();
    };
  }, [lightboxOpen, goNext, goPrevious]);

  // 0 photos: editorial Warm Stone category-icon placeholder frame
  if (total === 0) {
    return (
      <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-3 overflow-hidden rounded-[6px] border border-border bg-secondary px-6 text-center text-muted-foreground">
        <span className="flex size-16 items-center justify-center rounded-[4px] border border-border bg-card text-foreground">
          <ListingCategoryIcon category={category} className="size-8" />
        </span>
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-foreground">
            {categoryLabel}
          </p>
          <p className="text-xs text-muted-foreground">{t('gallery.noPhotos')}</p>
        </div>
      </div>
    );
  }

  const activeImageUrl = images[safeIndex];

  return (
    <section className="space-y-3" aria-label={t('gallery.regionLabel')}>
      {/* Main Photo Frame */}
      <div className="group relative aspect-[4/3] w-full overflow-hidden rounded-[6px] border border-border bg-secondary">
        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          aria-label={t('gallery.openLightbox', {
            current: safeIndex + 1,
            total,
          })}
          className="block size-full cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        >
          <img
            src={activeImageUrl}
            alt={t('gallery.photoAlt', {
              title,
              index: safeIndex + 1,
              total,
            })}
            className="size-full object-cover"
          />
        </button>

        {/* Fullscreen hint icon */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 right-3 inline-flex size-9 items-center justify-center rounded-[4px] border border-border bg-card text-foreground transition-opacity duration-150 ease-out sm:opacity-0 sm:group-hover:opacity-100"
        >
          <Maximize2 className="size-4" />
        </span>

        {/* Previous / Next Navigation Arrows (when > 1 photo) */}
        {total > 1 && (
          <>
            <button
              type="button"
              onClick={goPrevious}
              aria-label={t('gallery.previousPhoto')}
              className={cn(
                'absolute top-1/2 left-2.5 flex size-11 -translate-y-1/2 items-center justify-center rounded-[4px] border border-border bg-card text-foreground transition-colors duration-150 ease-out cursor-pointer sm:size-10',
                'hover:border-outline-hover hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
              )}
            >
              <ChevronLeft className="size-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={goNext}
              aria-label={t('gallery.nextPhoto')}
              className={cn(
                'absolute top-1/2 right-2.5 flex size-11 -translate-y-1/2 items-center justify-center rounded-[4px] border border-border bg-card text-foreground transition-colors duration-150 ease-out cursor-pointer sm:size-10',
                'hover:border-outline-hover hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
              )}
            >
              <ChevronRight className="size-5" aria-hidden="true" />
            </button>
          </>
        )}

        {/* Photo Counter Badge */}
        {total > 1 && (
          <span
            aria-live="polite"
            className="pointer-events-none absolute right-3 bottom-3 rounded-[4px] border border-border bg-card px-2.5 py-1 text-xs font-semibold tabular-nums text-foreground"
          >
            {t('gallery.counter', { current: safeIndex + 1, total })}
          </span>
        )}
      </div>

      {/* Thumbnail Strip (when > 1 photo) */}
      {total > 1 && (
        <div
          className="grid grid-cols-4 gap-2.5"
          role="group"
          aria-label={t('gallery.thumbnailsLabel')}
        >
          {images.map((url, index) => {
            const isActive = index === safeIndex;
            return (
              <button
                key={`${url}-${index}`}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-current={isActive ? 'true' : undefined}
                aria-label={t('gallery.selectPhoto', { index: index + 1, total })}
                className={cn(
                  'relative min-h-11 aspect-[4/3] overflow-hidden rounded-[4px] bg-secondary transition-colors duration-150 ease-out cursor-pointer',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                  isActive
                    ? 'border-2 border-primary'
                    : 'border border-border hover:border-outline-hover',
                )}
              >
                <img
                  src={url}
                  alt=""
                  loading="lazy"
                  className="size-full object-cover"
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Accessible Lightbox Dialog */}
      {lightboxOpen && (
        <div
          ref={lightboxDialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={t('gallery.lightboxLabel', {
            title,
            current: safeIndex + 1,
            total,
          })}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setLightboxOpen(false);
            }
          }}
        >
          {/* Close button */}
          <button
            ref={lightboxCloseBtnRef}
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label={t('gallery.closeLightbox')}
            className="absolute top-4 right-4 z-10 flex size-11 items-center justify-center rounded-[4px] border border-border bg-card text-foreground transition-colors duration-150 ease-out hover:border-outline-hover hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
          >
            <X className="size-5" aria-hidden="true" />
          </button>

          {/* Previous / Next inside lightbox */}
          {total > 1 && (
            <>
              <button
                type="button"
                onClick={goPrevious}
                aria-label={t('gallery.previousPhoto')}
                className="absolute top-1/2 left-4 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-[4px] border border-border bg-card text-foreground transition-colors duration-150 ease-out hover:border-outline-hover hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
              >
                <ChevronLeft className="size-5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={goNext}
                aria-label={t('gallery.nextPhoto')}
                className="absolute top-1/2 right-4 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-[4px] border border-border bg-card text-foreground transition-colors duration-150 ease-out hover:border-outline-hover hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
              >
                <ChevronRight className="size-5" aria-hidden="true" />
              </button>
            </>
          )}

          <div className="relative flex max-h-[85vh] max-w-5xl flex-col items-center gap-3">
            <img
              src={activeImageUrl}
              alt={t('gallery.photoAlt', {
                title,
                index: safeIndex + 1,
                total,
              })}
              className="max-h-[80vh] max-w-full rounded-[4px] border border-border object-contain"
            />
            {total > 1 && (
              <span className="rounded-[4px] border border-border bg-card px-3 py-1 text-xs font-semibold tabular-nums text-foreground">
                {t('gallery.counter', { current: safeIndex + 1, total })}
              </span>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
