import * as React from 'react';
import { AlertCircle, Loader2, MailCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useLocation, useNavigate, type Location } from 'react-router-dom';
import { AccountTypeSelector } from '@/components/auth/AccountTypeSelector';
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
import type { AccountType } from '@/types/database';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface SignupFieldErrors {
  displayName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

interface RedirectLocationState {
  from?: Location;
}

function getSafeRedirectTarget(state: unknown): string {
  const from = (state as RedirectLocationState | null)?.from;
  if (!from?.pathname) {
    return '/';
  }
  if (from.pathname === '/login' || from.pathname === '/signup') {
    return '/';
  }
  return `${from.pathname}${from.search ?? ''}${from.hash ?? ''}`;
}

export function SignupPage() {
  const { t } = useTranslation('auth');
  const { user, loading, signUp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [accountType, setAccountType] = React.useState<AccountType>('individual');
  const [displayName, setDisplayName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [fieldErrors, setFieldErrors] = React.useState<SignupFieldErrors>({});
  const [formError, setFormError] = React.useState<AuthErrorKey | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [signupComplete, setSignupComplete] = React.useState(false);
  const [confirmationEmail, setConfirmationEmail] = React.useState<string | null>(null);

  const isOrganization = accountType === 'organization';

  const validate = (): boolean => {
    const nextErrors: SignupFieldErrors = {};
    const trimmedName = displayName.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      nextErrors.displayName = 'validation.displayNameRequired';
    } else if (trimmedName.length < 2) {
      nextErrors.displayName = 'validation.displayNameMinLength';
    } else if (trimmedName.length > 100) {
      nextErrors.displayName = 'validation.displayNameMaxLength';
    }

    if (!trimmedEmail) {
      nextErrors.email = 'validation.emailRequired';
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = 'validation.emailInvalid';
    }

    if (!password) {
      nextErrors.password = 'validation.passwordRequired';
    } else if (password.length < 8) {
      nextErrors.password = 'validation.passwordMinLength';
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = 'validation.confirmPasswordRequired';
    } else if (password !== confirmPassword) {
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
      const { error, session } = await signUp({
        email,
        password,
        displayName,
        accountType,
      });

      if (error) {
        setFormError(mapAuthErrorToKey(error));
        return;
      }

      if (session) {
        setSignupComplete(true);
        navigate('/onboarding', { replace: true });
      } else {
        setSignupComplete(true);
        setConfirmationEmail(email.trim());
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-4 text-foreground"
      >
        <Loader2 className="size-7 animate-spin text-primary" aria-hidden="true" />
        <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
      </div>
    );
  }

  if (user && !submitting && !signupComplete) {
    return <Navigate to={getSafeRedirectTarget(location.state)} replace />;
  }

  if (confirmationEmail) {
    return (
      <AuthLayout maxWidth="2xl">
        <Card>
          <CardHeader className="items-center text-center">
            <span className="mb-2 flex size-12 items-center justify-center rounded-full bg-offer-bg text-offer">
              <MailCheck className="size-6" aria-hidden="true" />
            </span>
            <h1 className="text-2xl leading-tight font-bold tracking-tight text-foreground">
              {t('signup.checkEmail.title')}
            </h1>
            <CardDescription className="pt-1">
              {t('signup.checkEmail.description', { email: confirmationEmail })}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 text-center">
            <p className="text-xs text-muted-foreground">{t('signup.checkEmail.spamHint')}</p>
            <Button asChild className="w-full" size="lg">
              <Link to="/login">{t('signup.checkEmail.goToLogin')}</Link>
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
            {t('signup.title')}
          </h1>
          <CardDescription>{t('signup.subtitle')}</CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {formError && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertDescription>{t(`errors.${formError}`)}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <AccountTypeSelector
              value={accountType}
              onChange={setAccountType}
              disabled={submitting}
            />

            <div className="space-y-1.5">
              <Label htmlFor="signup-display-name">
                {isOrganization
                  ? t('signup.displayNameOrgLabel')
                  : t('signup.displayNameIndividualLabel')}
              </Label>
              <Input
                id="signup-display-name"
                type="text"
                autoComplete={isOrganization ? 'organization' : 'name'}
                maxLength={100}
                placeholder={
                  isOrganization
                    ? t('signup.displayNameOrgPlaceholder')
                    : t('signup.displayNameIndividualPlaceholder')
                }
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  if (fieldErrors.displayName) {
                    setFieldErrors((prev) => ({ ...prev, displayName: undefined }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.displayName)}
                aria-describedby={fieldErrors.displayName ? 'signup-display-name-error' : undefined}
                disabled={submitting}
              />
              {fieldErrors.displayName && (
                <p id="signup-display-name-error" role="alert" className="text-xs text-destructive">
                  {t(fieldErrors.displayName)}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="signup-email">{t('signup.emailLabel')}</Label>
              <Input
                id="signup-email"
                type="email"
                autoComplete="email"
                inputMode="email"
                placeholder={t('signup.emailPlaceholder')}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => ({ ...prev, email: undefined }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? 'signup-email-error' : undefined}
                disabled={submitting}
              />
              {fieldErrors.email && (
                <p id="signup-email-error" role="alert" className="text-xs text-destructive">
                  {t(fieldErrors.email)}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="signup-password">{t('signup.passwordLabel')}</Label>
              <PasswordInput
                id="signup-password"
                autoComplete="new-password"
                placeholder={t('signup.passwordPlaceholder')}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({ ...prev, password: undefined }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={
                  fieldErrors.password ? 'signup-password-error' : 'signup-password-hint'
                }
                disabled={submitting}
              />
              {fieldErrors.password ? (
                <p id="signup-password-error" role="alert" className="text-xs text-destructive">
                  {t(fieldErrors.password)}
                </p>
              ) : (
                <p id="signup-password-hint" className="text-xs text-muted-foreground">
                  {t('signup.passwordHint')}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="signup-confirm-password">{t('signup.confirmPasswordLabel')}</Label>
              <PasswordInput
                id="signup-confirm-password"
                autoComplete="new-password"
                placeholder={t('signup.confirmPasswordPlaceholder')}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (fieldErrors.confirmPassword) {
                    setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                aria-describedby={
                  fieldErrors.confirmPassword ? 'signup-confirm-password-error' : undefined
                }
                disabled={submitting}
              />
              {fieldErrors.confirmPassword && (
                <p
                  id="signup-confirm-password-error"
                  role="alert"
                  className="text-xs text-destructive"
                >
                  {t(fieldErrors.confirmPassword)}
                </p>
              )}
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={submitting}>
              {submitting && <Loader2 className="animate-spin" aria-hidden="true" />}
              <span>{submitting ? t('signup.submitting') : t('signup.submit')}</span>
            </Button>
          </form>
        </CardContent>

        <CardFooter className="justify-center border-t border-border pt-5 text-sm text-muted-foreground">
          <p className="text-center">
            {t('signup.hasAccount')}{' '}
            <Link
              to="/login"
              className="rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {t('signup.signInLink')}
            </Link>
          </p>
        </CardFooter>
      </Card>
    </AuthLayout>
  );
}
