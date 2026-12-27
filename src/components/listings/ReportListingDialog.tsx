import * as React from 'react';
import { AlertCircle, Flag, Loader2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  translateMessage,
  type TranslatableMessage,
} from '@/lib/i18n-message';
import {
  LISTING_REPORT_REASONS,
  REPORT_DETAILS_MAX_LENGTH,
  REPORT_OTHER_MIN_LENGTH,
  submitListingReport,
} from '@/lib/listing-reports';
import { cn } from '@/lib/utils';
import type { ListingReportReason } from '@/types/database';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

export interface ReportListingDialogProps {
  open: boolean;
  onClose: () => void;
  onReported: (options?: { alreadyReported?: boolean }) => void;
  listingId: string;
  listingTitle: string;
  reporterId: string;
}

export function ReportListingDialog(props: ReportListingDialogProps) {
  if (!props.open) {
    return null;
  }

  return <ReportListingDialogContent key={props.listingId} {...props} />;
}

function ReportListingDialogContent({
  onClose,
  onReported,
  listingId,
  listingTitle,
  reporterId,
}: ReportListingDialogProps) {
  const { t } = useTranslation('listings');
  const titleId = React.useId();
  const descriptionId = React.useId();
  const detailsId = React.useId();
  const detailsHintId = React.useId();
  const detailsErrorId = React.useId();
  const reasonErrorId = React.useId();

  const [reason, setReason] = React.useState<ListingReportReason | null>(null);
  const [details, setDetails] = React.useState('');
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [reasonError, setReasonError] = React.useState<TranslatableMessage | null>(null);
  const [detailsError, setDetailsError] = React.useState<TranslatableMessage | null>(null);
  const [submitError, setSubmitError] = React.useState<TranslatableMessage | null>(null);

  const panelRef = React.useRef<HTMLDivElement | null>(null);
  const closeButtonRef = React.useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = React.useRef<HTMLElement | null>(null);
  const onCloseRef = React.useRef(onClose);
  const isSubmittingRef = React.useRef(false);

  React.useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  React.useEffect(() => {
    isSubmittingRef.current = isSubmitting;
  }, [isSubmitting]);

  // Focus trap, Escape key, body scroll lock, and return focus
  React.useEffect(() => {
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
        if (!isSubmittingRef.current) {
          onCloseRef.current();
        }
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
  }, []);

  const isOtherSelected = reason === 'other';
  const detailsLength = details.length;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isSubmittingRef.current) {
      return;
    }

    setReasonError(null);
    setDetailsError(null);
    setSubmitError(null);

    if (!reason) {
      setReasonError({ key: 'report.validation.reasonRequired' });
      return;
    }

    const trimmedDetails = details.trim();
    if (trimmedDetails.length > REPORT_DETAILS_MAX_LENGTH) {
      setDetailsError({
        key: 'report.validation.detailsMaxLength',
        params: { max: REPORT_DETAILS_MAX_LENGTH },
      });
      return;
    }

    if (reason === 'other' && trimmedDetails.length < REPORT_OTHER_MIN_LENGTH) {
      setDetailsError({
        key: 'report.validation.otherDetailsMinLength',
        params: { min: REPORT_OTHER_MIN_LENGTH },
      });
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);

    try {
      const result = await submitListingReport({
        listingId,
        reporterId,
        reason,
        details: trimmedDetails,
      });

      if (result.ok) {
        onReported({ alreadyReported: false });
        onClose();
        return;
      }

      if (result.code === 'duplicate') {
        onReported({ alreadyReported: true });
        onClose();
        return;
      }

      if (result.code === 'details_required_for_other') {
        setDetailsError({
          key: 'report.validation.otherDetailsMinLength',
          params: { min: REPORT_OTHER_MIN_LENGTH },
        });
        return;
      }

      if (result.code === 'details_too_long') {
        setDetailsError({
          key: 'report.validation.detailsMaxLength',
          params: { max: REPORT_DETAILS_MAX_LENGTH },
        });
        return;
      }

      if (result.code === 'not_configured') {
        setSubmitError({ key: 'report.errors.notConfigured' });
        return;
      }

      setSubmitError({ key: 'report.errors.submitFailed' });
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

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
        onClick={() => {
          if (!isSubmitting) {
            onClose();
          }
        }}
        aria-hidden="true"
      />

      {/* Modal panel */}
      <div
        ref={panelRef}
        className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-border bg-card p-6 text-card-foreground shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <Flag className="size-5" aria-hidden="true" />
            </span>
            <h2
              id={titleId}
              className="text-lg font-semibold tracking-tight text-foreground"
            >
              {t('report.dialogTitle')}
            </h2>
          </div>

          <Button
            ref={closeButtonRef}
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label={t('report.closeLabel')}
            className="-mt-1 -mr-2 min-h-11 min-w-11 sm:min-h-9 sm:min-w-9"
          >
            <X aria-hidden="true" />
          </Button>
        </div>

        <p
          id={descriptionId}
          className="mt-3 text-sm leading-relaxed text-muted-foreground"
        >
          {t('report.dialogDescription', { title: listingTitle })}
        </p>

        <form onSubmit={(event) => void handleSubmit(event)} noValidate className="mt-5 space-y-5">
          {/* Reason radio group */}
          <fieldset
            className="space-y-2.5"
            aria-describedby={reasonError ? reasonErrorId : undefined}
            disabled={isSubmitting}
          >
            <legend className="text-sm font-medium text-foreground">
              {t('report.reasonLegend')}
            </legend>

            <div className="space-y-2">
              {LISTING_REPORT_REASONS.map((option) => {
                const isSelected = reason === option;
                return (
                  <label
                    key={option}
                    className={cn(
                      'flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 text-sm transition-colors',
                      'focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-card',
                      isSelected
                        ? 'border-primary bg-primary/5 font-medium text-foreground'
                        : 'border-border bg-background text-foreground hover:bg-muted/50',
                      isSubmitting && 'cursor-not-allowed opacity-60',
                    )}
                  >
                    <input
                      type="radio"
                      name="listing-report-reason"
                      value={option}
                      checked={isSelected}
                      onChange={() => {
                        setReason(option);
                        setReasonError(null);
                        if (option !== 'other') {
                          setDetailsError(null);
                        }
                      }}
                      className="size-4 shrink-0 accent-primary"
                    />
                    <span className="leading-snug">
                      {t(`report.reasons.${option}`)}
                    </span>
                  </label>
                );
              })}
            </div>

            {reasonError && (
              <p
                id={reasonErrorId}
                role="alert"
                className="flex items-center gap-1.5 text-xs font-medium text-destructive"
              >
                <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{translateMessage(t, reasonError)}</span>
              </p>
            )}
          </fieldset>

          {/* Details textarea */}
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <Label htmlFor={detailsId}>
                {isOtherSelected
                  ? t('report.detailsLabelRequired')
                  : t('report.detailsLabelOptional')}
                {isOtherSelected && (
                  <span className="ml-0.5 text-destructive" aria-hidden="true">
                    *
                  </span>
                )}
              </Label>
              <span
                className={cn(
                  'text-xs tabular-nums',
                  detailsLength > REPORT_DETAILS_MAX_LENGTH
                    ? 'font-medium text-destructive'
                    : 'text-muted-foreground',
                )}
                aria-live="polite"
              >
                {t('report.counter', {
                  count: detailsLength,
                  max: REPORT_DETAILS_MAX_LENGTH,
                })}
              </span>
            </div>

            <Textarea
              id={detailsId}
              value={details}
              onChange={(event) => {
                setDetails(event.target.value);
                if (detailsError) {
                  setDetailsError(null);
                }
              }}
              maxLength={REPORT_DETAILS_MAX_LENGTH}
              required={isOtherSelected}
              disabled={isSubmitting}
              aria-invalid={Boolean(detailsError)}
              aria-describedby={
                [
                  isOtherSelected ? detailsHintId : null,
                  detailsError ? detailsErrorId : null,
                ]
                  .filter(Boolean)
                  .join(' ') || undefined
              }
              placeholder={
                isOtherSelected
                  ? t('report.detailsPlaceholderOther', {
                      min: REPORT_OTHER_MIN_LENGTH,
                    })
                  : t('report.detailsPlaceholderOptional')
              }
              rows={3}
            />

            {isOtherSelected && !detailsError && (
              <p id={detailsHintId} className="text-xs text-muted-foreground">
                {t('report.detailsOtherHint', { min: REPORT_OTHER_MIN_LENGTH })}
              </p>
            )}

            {detailsError && (
              <p
                id={detailsErrorId}
                role="alert"
                className="flex items-center gap-1.5 text-xs font-medium text-destructive"
              >
                <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{translateMessage(t, detailsError)}</span>
              </p>
            )}
          </div>

          {submitError && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertDescription>{translateMessage(t, submitError)}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col-reverse gap-2.5 pt-1 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
              className="min-h-11 w-full sm:min-h-9 sm:w-auto"
            >
              {t('report.cancel')}
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={isSubmitting}
              className="min-h-11 w-full sm:min-h-9 sm:w-auto"
            >
              {isSubmitting ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <Flag aria-hidden="true" />
              )}
              <span>
                {isSubmitting ? t('report.submitting') : t('report.submit')}
              </span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
