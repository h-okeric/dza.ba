import * as React from 'react';
import { AlertCircle, ArrowLeft, Loader2, MailCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { mapAuthErrorToKey, type AuthErrorKey } from '@/lib/auth-errors';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ForgotPasswordPage() {
  const { t } = useTranslation('auth');
  const { resetPasswordForEmail } = useAuth();

  const [email, setEmail] = React.useState('');
  const [emailError, setEmailError] = React.useState<string | undefined>();
  const [formError, setFormError] = React.useState<AuthErrorKey | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [sentToEmail, setSentToEmail] = React.useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setEmailError('validation.emailRequired');
      return;
    }
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setEmailError('validation.emailInvalid');
      return;
    }

    setEmailError(undefined);
    setSubmitting(true);
    try {
      const { error } = await resetPasswordForEmail(trimmedEmail);
      if (error) {
        setFormError(mapAuthErrorToKey(error));
        return;
      }
      setSentToEmail(trimmedEmail);
    } finally {
      setSubmitting(false);
    }
  };

  if (sentToEmail) {
    return (
      <AuthLayout maxWidth="2xl">
        <Card>
          <CardHeader className="items-center text-center">
            <span className="mb-2 flex size-12 items-center justify-center rounded-full bg-offer-bg text-offer">
              <MailCheck className="size-6" aria-hidden="true" />
            </span>
            <h1 className="text-2xl leading-tight font-bold tracking-tight text-foreground">
              {t('forgotPassword.success.title')}
            </h1>
            <CardDescription className="pt-1">
              {t('forgotPassword.success.description', { email: sentToEmail })}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 text-center">
            <p className="text-xs text-muted-foreground">{t('forgotPassword.success.spamHint')}</p>
            <Button asChild variant="outline" className="w-full" size="lg">
              <Link to="/login">
                <ArrowLeft aria-hidden="true" />
                <span>{t('forgotPassword.backToLogin')}</span>
              </Link>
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
            {t('forgotPassword.title')}
          </h1>
          <CardDescription>{t('forgotPassword.subtitle')}</CardDescription>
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
              <Label htmlFor="forgot-email">{t('forgotPassword.emailLabel')}</Label>
              <Input
                id="forgot-email"
                type="email"
                autoComplete="email"
                inputMode="email"
                placeholder={t('forgotPassword.emailPlaceholder')}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailError) {
                    setEmailError(undefined);
                  }
                }}
                aria-invalid={Boolean(emailError)}
                aria-describedby={emailError ? 'forgot-email-error' : undefined}
                disabled={submitting}
              />
              {emailError && (
                <p id="forgot-email-error" role="alert" className="text-xs text-destructive">
                  {t(emailError)}
                </p>
              )}
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={submitting}>
              {submitting && <Loader2 className="animate-spin" aria-hidden="true" />}
              <span>{submitting ? t('forgotPassword.submitting') : t('forgotPassword.submit')}</span>
            </Button>
          </form>
        </CardContent>

        <CardFooter className="justify-center border-t border-border pt-5">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>{t('forgotPassword.backToLogin')}</span>
          </Link>
        </CardFooter>
      </Card>
    </AuthLayout>
  );
}
