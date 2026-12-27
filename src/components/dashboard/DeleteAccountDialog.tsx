import * as React from 'react';
import { AlertCircle, AlertTriangle, Loader2, Trash2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { removeListingImagesFromStorage } from '@/lib/listing-storage';
import { removeAvatarFromStorage } from '@/lib/profiles';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

export interface DeleteAccountDialogProps {
  open: boolean;
  onClose: () => void;
}

export function DeleteAccountDialog({ open, onClose }: DeleteAccountDialogProps) {
  if (!open) {
    return null;
  }

  return <DeleteAccountDialogContent onClose={onClose} />;
}

function DeleteAccountDialogContent({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation('profile');
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const titleId = React.useId();
  const descriptionId = React.useId();
  const inputId = React.useId();

  const [confirmInput, setConfirmInput] = React.useState('');
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [errorKey, setErrorKey] = React.useState<string | null>(null);

  const panelRef = React.useRef<HTMLDivElement | null>(null);
  const cancelButtonRef = React.useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = React.useRef<HTMLElement | null>(null);
  const onCloseRef = React.useRef(onClose);
  const isDeletingRef = React.useRef(false);

  React.useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  React.useEffect(() => {
    isDeletingRef.current = isDeleting;
  }, [isDeleting]);

  // Focus trap, Escape key, scroll lock, and return focus
  React.useEffect(() => {
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    cancelButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (!isDeletingRef.current) {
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

  const expectedKeyword = t('dashboard.settings.deleteAccount.confirmKeyword');
  const isConfirmed =
    confirmInput.trim().toLocaleUpperCase() ===
    expectedKeyword.toLocaleUpperCase();

  const handleConfirmDelete = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isConfirmed || isDeletingRef.current || !user || !isSupabaseConfigured) {
      return;
    }

    setErrorKey(null);
    isDeletingRef.current = true;
    setIsDeleting(true);

    try {
      // 1. Best-effort Storage cleanup while still authenticated
      try {
        if (profile?.avatar_url) {
          await removeAvatarFromStorage(profile.avatar_url);
        }

        const { data: userListings } = await supabase
          .from('listings')
          .select('image_urls')
          .eq('user_id', user.id);

        if (userListings && userListings.length > 0) {
          const allImageUrls = userListings.flatMap((row) => row.image_urls ?? []);
          if (allImageUrls.length > 0) {
            await removeListingImagesFromStorage(allImageUrls);
          }
        }
      } catch {
        // Best-effort cleanup — proceed with account deletion
      }

      // 2. Call SECURITY DEFINER RPC to permanently delete the account
      const { error: rpcError } = await supabase.rpc('delete_my_account');
      if (rpcError) {
        setErrorKey('dashboard.settings.deleteAccount.error');
        return;
      }

      // 3. Navigate to public Home first so <ProtectedRoute> on /dashboard
      // cannot race against SIGNED_OUT and redirect to /login
      navigate('/', { replace: true, state: { accountDeleted: true } });

      // 4. Best-effort local sign-out after leaving the protected route
      void supabase.auth.signOut({ scope: 'local' }).catch(() => {
        // Ignore signOut errors after account deletion
      });
    } catch {
      setErrorKey('dashboard.settings.deleteAccount.error');
    } finally {
      isDeletingRef.current = false;
      setIsDeleting(false);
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
          if (!isDeleting) {
            onClose();
          }
        }}
        aria-hidden="true"
      />

      {/* Modal panel */}
      <div
        ref={panelRef}
        className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-destructive/40 bg-card p-6 text-card-foreground shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-destructive/15 text-destructive">
              <AlertTriangle className="size-5" aria-hidden="true" />
            </span>
            <h2
              id={titleId}
              className="text-lg font-semibold tracking-tight text-foreground"
            >
              {t('dashboard.settings.deleteAccount.dialogTitle')}
            </h2>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            disabled={isDeleting}
            aria-label={t('dashboard.settings.deleteAccount.closeLabel')}
            className="-mt-1 -mr-2 min-h-11 min-w-11 sm:min-h-9 sm:min-w-9"
          >
            <X aria-hidden="true" />
          </Button>
        </div>

        <div
          id={descriptionId}
          className="mt-4 space-y-3 text-sm leading-relaxed text-muted-foreground"
        >
          <p>{t('dashboard.settings.deleteAccount.dialogDescription')}</p>
          <ul className="list-disc space-y-1.5 pl-5 text-xs text-foreground/90 sm:text-sm">
            <li>{t('dashboard.settings.deleteAccount.consequences.profile')}</li>
            <li>{t('dashboard.settings.deleteAccount.consequences.listings')}</li>
            <li>{t('dashboard.settings.deleteAccount.consequences.saved')}</li>
            <li>{t('dashboard.settings.deleteAccount.consequences.messages')}</li>
            <li>{t('dashboard.settings.deleteAccount.consequences.avatar')}</li>
          </ul>
        </div>

        <form onSubmit={(e) => void handleConfirmDelete(e)} className="mt-5 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor={inputId}>
              {t('dashboard.settings.deleteAccount.confirmLabel', {
                keyword: expectedKeyword,
              })}
              <span className="ml-0.5 text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <Input
              id={inputId}
              type="text"
              autoComplete="off"
              spellCheck={false}
              value={confirmInput}
              onChange={(e) => setConfirmInput(e.target.value)}
              placeholder={t('dashboard.settings.deleteAccount.confirmPlaceholder', {
                keyword: expectedKeyword,
              })}
              disabled={isDeleting}
              className="min-h-11 sm:min-h-10"
            />
          </div>

          {errorKey && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertDescription>{t(errorKey)}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
            <Button
              ref={cancelButtonRef}
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isDeleting}
              className="min-h-11 w-full sm:min-h-9 sm:w-auto"
            >
              {t('dashboard.settings.deleteAccount.cancel')}
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={!isConfirmed || isDeleting}
              className="min-h-11 w-full sm:min-h-9 sm:w-auto"
            >
              {isDeleting ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 aria-hidden="true" />
              )}
              <span>
                {isDeleting
                  ? t('dashboard.settings.deleteAccount.deleting')
                  : t('dashboard.settings.deleteAccount.confirmButton')}
              </span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
