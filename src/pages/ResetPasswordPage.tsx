import * as React from 'react';
import { AlertCircle, CheckCircle2, KeyRound, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { mapAuthErrorToKey, type AuthErrorKey } from '@/lib/auth-errors';

interface ResetFieldErrors {
  newPassword?: string;
  confirmPassword?: string;
}

export function ResetPasswordPage() {
  const { t } = useTranslation('auth');
  const { session, loading, isRecoveryMode, updatePassword } = useAuth();

  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [fieldErrors, setFieldErrors] = React.useState<ResetFieldErrors>({});
  const [formError, setFormError] = React.useState<AuthErrorKey | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [updated, setUpdated] = React.useState(false);

  const canReset = Boolean(session || isRecoveryMode);

  const validate = (): boolean => {
    const nextErrors: ResetFieldErrors = {};

    if (!newPassword) {
      nextErrors.newPassword = 'validation.passwordRequired';
    } else if (newPassword.length < 8) {
      nextErrors.newPassword = 'validation.passwordMinLength';
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = 'validation.confirmPasswordRequired';
    } else if (newPassword !== confirmPassword) {
      nextErrors.confirmPassword = 'validation.passwordsMismatch';
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    if (!validate()) {
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await updatePassword(newPassword);
      if (error) {
        setFormError(mapAuthErrorToKey(error));
        return;
      }
      setUpdated(true);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <AuthLayout maxWidth="2xl">
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col items-center justify-center gap-3 py-16 text-center"
        >
          <Loader2 className="size-7 animate-spin text-primary" aria-hidden="true" />
          <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
        </div>
      </AuthLayout>
    );
  }

  if (updated) {
    return (
      <AuthLayout maxWidth="2xl">
        <Card>
          <CardHeader className="items-center text-center">
            <span className="mb-2 flex size-12 items-center justify-center rounded-full bg-offer-bg text-offer">
              <CheckCircle2 className="size-6" aria-hidden="true" />
            </span>
            <h1 className="text-2xl leading-tight font-bold tracking-tight text-foreground">
              {t('resetPassword.success.title')}
            </h1>
            <CardDescription className="pt-1">
              {t('resetPassword.success.description')}
            </CardDescription>
          </CardHeader>

          <CardContent className="flex flex-col gap-3">
            <Button asChild size="lg" className="w-full">
              <Link to="/">{t('resetPassword.success.continueHome')}</Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="w-full">
              <Link to="/onboarding">{t('resetPassword.success.continueOnboarding')}</Link>
            </Button>
          </CardContent>
        </Card>
      </AuthLayout>
    );
  }

  if (!canReset) {
    return (
      <AuthLayout maxWidth="2xl">
        <Card>
          <CardHeader className="items-center text-center">
            <span className="mb-2 flex size-12 items-center justify-center rounded-full bg-need-bg text-need">
              <KeyRound className="size-6" aria-hidden="true" />
            </span>
            <h1 className="text-2xl leading-tight font-bold tracking-tight text-foreground">
              {t('resetPassword.invalidLink.title')}
            </h1>
            <CardDescription className="pt-1">
              {t('resetPassword.invalidLink.description')}
            </CardDescription>
          </CardHeader>

          <CardContent className="flex flex-col gap-3">
            <Button asChild size="lg" className="w-full">
              <Link to="/forgot-password">{t('resetPassword.invalidLink.requestNew')}</Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="w-full">
              <Link to="/login">{t('resetPassword.invalidLink.backToLogin')}</Link>
            </Button>
          </CardContent>
        </Card>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout maxWidth="2xl">
      <Card>
        <CardHeader>
          <h1 className="text-2xl leading-tight font-bold tracking-tight text-foreground">
            {t('resetPassword.title')}
          </h1>
          <CardDescription>{t('resetPassword.subtitle')}</CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {formError && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertDescription>{t(`errors.${formError}`)}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="reset-new-password">{t('resetPassword.newPasswordLabel')}</Label>
              <PasswordInput
                id="reset-new-password"
                autoComplete="new-password"
                placeholder={t('resetPassword.newPasswordPlaceholder')}
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (fieldErrors.newPassword) {
                    setFieldErrors((prev) => ({ ...prev, newPassword: undefined }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.newPassword)}
                aria-describedby={
                  fieldErrors.newPassword ? 'reset-new-password-error' : 'reset-password-hint'
                }
                disabled={submitting}
              />
              {fieldErrors.newPassword ? (
                <p id="reset-new-password-error" role="alert" className="text-xs text-destructive">
                  {t(fieldErrors.newPassword)}
                </p>
              ) : (
                <p id="reset-password-hint" className="text-xs text-muted-foreground">
                  {t('signup.passwordHint')}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reset-confirm-password">
                {t('resetPassword.confirmPasswordLabel')}
              </Label>
              <PasswordInput
                id="reset-confirm-password"
                autoComplete="new-password"
                placeholder={t('resetPassword.confirmPasswordPlaceholder')}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (fieldErrors.confirmPassword) {
                    setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                aria-describedby={
                  fieldErrors.confirmPassword ? 'reset-confirm-password-error' : undefined
                }
                disabled={submitting}
              />
              {fieldErrors.confirmPassword && (
                <p
                  id="reset-confirm-password-error"
                  role="alert"
                  className="text-xs text-destructive"
                >
                  {t(fieldErrors.confirmPassword)}
                </p>
              )}
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={submitting}>
              {submitting && <Loader2 className="animate-spin" aria-hidden="true" />}
              <span>{submitting ? t('resetPassword.submitting') : t('resetPassword.submit')}</span>
            </Button>
          </form>
        </CardContent>
      </Card>
    </AuthLayout>
  );
}
