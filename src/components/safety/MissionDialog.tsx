import * as React from 'react';
import {
  HeartHandshake,
  MapPin,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

type MissionPillarKey =
  | 'alwaysFree'
  | 'everyoneWelcome'
  | 'acrossBih'
  | 'privacyFirst';

const MISSION_PILLARS: ReadonlyArray<{
  key: MissionPillarKey;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  iconClasses: string;
}> = [
  {
    key: 'alwaysFree',
    icon: HeartHandshake,
    iconClasses: 'bg-offer-bg text-offer-foreground border-offer-border',
  },
  {
    key: 'everyoneWelcome',
    icon: Users,
    iconClasses: 'bg-secondary text-foreground border-border',
  },
  {
    key: 'acrossBih',
    icon: MapPin,
    iconClasses: 'bg-need-bg text-need-foreground border-need-border',
  },
  {
    key: 'privacyFirst',
    icon: ShieldCheck,
    iconClasses: 'bg-offer-bg text-offer-foreground border-offer-border',
  },
];

export interface MissionDialogProps {
  open: boolean;
  onClose: () => void;
}

export function MissionDialog({ open, onClose }: MissionDialogProps) {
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
        className="fixed inset-0 bg-foreground/50 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal panel */}
      <div
        ref={panelRef}
        className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[6px] border border-border bg-card p-6 text-card-foreground"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center rounded-[4px] border-[1.5px] border-primary bg-background px-2 py-0.5 font-heading text-base font-bold tracking-tight text-foreground">
              {t('app.name')}
            </span>
            <h2
              id={titleId}
              className="font-heading text-xl font-semibold tracking-tight text-foreground"
            >
              {t('mission.dialogTitle')}
            </h2>
          </div>

          <Button
            ref={closeButtonRef}
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label={t('mission.closeLabel')}
            className="-mt-1 -mr-2 min-h-11 min-w-11 sm:min-h-9 sm:min-w-9"
          >
            <X aria-hidden="true" />
          </Button>
        </div>

        <p
          id={descriptionId}
          className="mt-4 text-sm leading-relaxed text-muted-foreground"
        >
          {t('mission.dialogSubtitle')}
        </p>

        <ul className="mt-5 space-y-3">
          {MISSION_PILLARS.map(({ key, icon: Icon, iconClasses }) => (
            <li
              key={key}
              className="flex items-start gap-3 rounded-[6px] border border-border bg-background p-3.5"
            >
              <span
                className={cn(
                  'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-[4px] border',
                  iconClasses,
                )}
              >
                <Icon className="size-4" aria-hidden={true} />
              </span>
              <div className="min-w-0 space-y-0.5">
                <h3 className="font-sans text-sm font-semibold text-foreground">
                  {t(`mission.pillars.${key}.title`)}
                </h3>
                <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {t(`mission.pillars.${key}.description`)}
                </p>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-6 flex justify-end border-t border-border pt-4">
          <Button
            type="button"
            variant="default"
            onClick={onClose}
            className="min-h-11 w-full sm:min-h-9 sm:w-auto"
          >
            {t('mission.gotIt')}
          </Button>
        </div>
      </div>
    </div>
  );
}

export interface MissionTriggerProps {
  label: string;
  className?: string;
}

export function MissionTrigger({ label, className }: MissionTriggerProps) {
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          'inline cursor-pointer rounded-[2px] text-foreground underline decoration-primary underline-offset-4 transition-colors duration-150 ease-out hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          className,
        )}
      >
        {label}
      </button>

      <MissionDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}
