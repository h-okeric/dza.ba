import * as React from 'react';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate, type Location } from 'react-router-dom';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { PasswordInput } from '@/components/auth/PasswordInput';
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

interface LoginLocationState {
  from?: Location;
  passwordReset?: boolean;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginPage() {
  const { t } = useTranslation('auth');
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = (location.state as LoginLocationState | null) ?? null;

  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [fieldErrors, setFieldErrors] = React.useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = React.useState<AuthErrorKey | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const validate = (): boolean => {
    const nextErrors: { email?: string; password?: string } = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      nextErrors.email = 'validation.emailRequired';
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = 'validation.emailInvalid';
    }

    if (!password) {
      nextErrors.password = 'validation.passwordRequired';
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
      const { error } = await signIn(email, password);
      if (error) {
        setFormError(mapAuthErrorToKey(error));
        return;
      }

      const from = locationState?.from;
      const target =
        from?.pathname && from.pathname !== '/login' && from.pathname !== '/signup'
          ? `${from.pathname}${from.search ?? ''}${from.hash ?? ''}`
          : '/';
      navigate(target, { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout maxWidth="2xl">
      <Card>
        <CardHeader>
          <h1 className="text-2xl leading-tight font-bold tracking-tight text-foreground">
            {t('login.title')}
          </h1>
          <CardDescription>{t('login.subtitle')}</CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {locationState?.passwordReset && (
            <Alert variant="success">
              <CheckCircle2 aria-hidden="true" />
              <AlertDescription>{t('login.passwordResetSuccess')}</AlertDescription>
            </Alert>
          )}

          {formError && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertDescription>{t(`errors.${formError}`)}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="login-email">{t('login.emailLabel')}</Label>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                inputMode="email"
                placeholder={t('login.emailPlaceholder')}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => ({ ...prev, email: undefined }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
                disabled={submitting}
              />
              {fieldErrors.email && (
                <p id="login-email-error" role="alert" className="text-xs text-destructive">
                  {t(fieldErrors.email)}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="login-password">{t('login.passwordLabel')}</Label>
                <Link
                  to="/forgot-password"
                  className="rounded-sm text-xs font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  {t('login.forgotPassword')}
                </Link>
              </div>
              <PasswordInput
                id="login-password"
                autoComplete="current-password"
                placeholder={t('login.passwordPlaceholder')}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({ ...prev, password: undefined }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
                disabled={submitting}
              />
              {fieldErrors.password && (
                <p id="login-password-error" role="alert" className="text-xs text-destructive">
                  {t(fieldErrors.password)}
                </p>
              )}
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={submitting}>
              {submitting && <Loader2 className="animate-spin" aria-hidden="true" />}
              <span>{submitting ? t('login.submitting') : t('login.submit')}</span>
            </Button>
          </form>
        </CardContent>

        <CardFooter className="justify-center border-t border-border pt-5 text-sm text-muted-foreground">
          <p className="text-center">
            {t('login.noAccount')}{' '}
            <Link
              to="/signup"
              className="rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {t('login.createAccount')}
            </Link>
          </p>
        </CardFooter>
      </Card>
    </AuthLayout>
  );
}
