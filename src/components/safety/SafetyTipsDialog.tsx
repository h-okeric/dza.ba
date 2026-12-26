import * as React from 'react';
import {
  BadgeCheck,
  Flag,
  HeartHandshake,
  Lock,
  MapPin,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, type ButtonProps } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

type SafetyTipKey =
  | 'free'
  | 'publicPlaces'
  | 'personalInfo'
  | 'orgVerification'
  | 'reportSuspicious';

const SAFETY_TIPS: ReadonlyArray<{
  key: SafetyTipKey;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  iconClasses: string;
}> = [
  {
    key: 'free',
    icon: HeartHandshake,
    iconClasses: 'bg-offer-bg text-offer-foreground border-offer-border',
  },
  {
    key: 'publicPlaces',
    icon: MapPin,
    iconClasses: 'bg-primary/10 text-primary border-primary/20',
  },
  {
    key: 'personalInfo',
    icon: Lock,
    iconClasses: 'bg-need-bg text-need-foreground border-need-border',
  },
  {
    key: 'orgVerification',
    icon: BadgeCheck,
    iconClasses: 'bg-offer-bg text-offer-foreground border-offer-border',
  },
  {
    key: 'reportSuspicious',
    icon: Flag,
    iconClasses: 'bg-destructive/10 text-destructive border-destructive/20',
  },
];

export interface SafetyTipsDialogProps {
  open: boolean;
  onClose: () => void;
}

export function SafetyTipsDialog({ open, onClose }: SafetyTipsDialogProps) {
  const { t } = useTranslation('common');
  const titleId = React.useId();
  const descriptionId = React.useId();

  const panelRef = React.useRef<HTMLDivElement | null>(null);
  const closeButtonRef = React.useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = React.useRef<HTMLElement | null>(null);
  const onCloseRef = React.useRef(onClose);

  React.useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  React.useEffect(() => {
    if (!open) {
      return;
    }

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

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

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocusRef.current?.focus();
    };
  }, [open]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-foreground/45 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal panel */}
      <div
        ref={panelRef}
        className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-border bg-card p-6 text-card-foreground shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <ShieldCheck className="size-5" aria-hidden="true" />
            </span>
            <h2
              id={titleId}
              className="text-lg font-semibold tracking-tight text-foreground"
            >
              {t('safety.dialogTitle')}
            </h2>
          </div>

          <Button
            ref={closeButtonRef}
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label={t('safety.closeLabel')}
            className="-mt-1 -mr-2 min-h-11 min-w-11 sm:min-h-9 sm:min-w-9"
          >
            <X aria-hidden="true" />
          </Button>
        </div>

        <p
          id={descriptionId}
          className="mt-3 text-sm leading-relaxed text-muted-foreground"
        >
          {t('safety.dialogSubtitle')}
        </p>

        <ul className="mt-5 space-y-3">
          {SAFETY_TIPS.map(({ key, icon: Icon, iconClasses }) => (
            <li
              key={key}
              className="flex items-start gap-3 rounded-lg border border-border bg-background/70 p-3.5"
            >
              <span
                className={cn(
                  'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border',
                  iconClasses,
                )}
              >
                <Icon className="size-4" aria-hidden={true} />
              </span>
              <div className="min-w-0 space-y-0.5">
                <h3 className="text-sm font-semibold text-foreground">
                  {t(`safety.tips.${key}.title`)}
                </h3>
                <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {t(`safety.tips.${key}.description`)}
                </p>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-6 flex justify-end">
          <Button
            type="button"
            variant="default"
            onClick={onClose}
            className="min-h-11 w-full sm:min-h-9 sm:w-auto"
          >
            {t('safety.gotIt')}
          </Button>
        </div>
      </div>
    </div>
  );
}

export interface SafetyTipsTriggerProps {
  variant?: 'button' | 'link';
  buttonVariant?: ButtonProps['variant'];
  size?: ButtonProps['size'];
  className?: string;
}

export function SafetyTipsTrigger({
  variant = 'button',
  buttonVariant = 'ghost',
  size = 'sm',
  className,
}: SafetyTipsTriggerProps) {
  const { t } = useTranslation('common');
  const [open, setOpen] = React.useState(false);

  return (
    <>
      {variant === 'link' ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={cn(
            'inline-flex min-h-11 sm:min-h-8 cursor-pointer items-center gap-1.5 rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            className,
          )}
        >
          <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" />
          <span>{t('safety.triggerLabel')}</span>
        </button>
      ) : (
        <Button
          type="button"
          variant={buttonVariant}
          size={size}
          onClick={() => setOpen(true)}
          className={cn('min-h-11 sm:min-h-9', className)}
        >
          <ShieldCheck aria-hidden="true" />
          <span>{t('safety.triggerLabel')}</span>
        </Button>
      )}

      <SafetyTipsDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}
