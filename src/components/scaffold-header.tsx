import * as React from 'react';
import { Building2, HeartHandshake, LogOut, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { LanguageSwitcher } from '@/components/language-switcher';
import { ThemeToggle } from '@/components/theme-toggle';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';

export function ScaffoldHeader() {
  const { t } = useTranslation();
  const { user, profile, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = React.useState(false);

  const displayName =
    profile?.display_name ??
    (typeof user?.user_metadata?.display_name === 'string' && user.user_metadata.display_name
      ? user.user_metadata.display_name
      : user?.email ?? t('nav.profileSetup'));

  const isOrganization =
    profile?.account_type === 'organization' ||
    user?.user_metadata?.account_type === 'organization';

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      navigate('/', { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur-sm">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
        <Link
          to="/"
          className="inline-flex shrink-0 items-center gap-2 rounded-md text-lg font-bold tracking-tight text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <HeartHandshake className="size-4" aria-hidden="true" />
          </span>
          <span>{t('app.name')}</span>
        </Link>

        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          {!loading && !user && (
            <nav
              aria-label={t('nav.accountNavLabel')}
              className="flex items-center gap-1 sm:gap-1.5"
            >
              <Button asChild variant="ghost" size="sm" className="min-h-10 px-2.5 sm:px-3">
                <Link to="/login">{t('nav.login')}</Link>
              </Button>
              <Button asChild size="sm" className="min-h-10 px-2.5 sm:px-3.5">
                <Link to="/signup">{t('nav.signup')}</Link>
              </Button>
            </nav>
          )}

          {!loading && user && (
            <div className="flex min-w-0 items-center gap-1 sm:gap-1.5">
              <Button
                asChild
                variant="outline"
                size="sm"
                className="min-h-10 max-w-32 px-2.5 sm:max-w-48 sm:px-3"
              >
                <Link to="/onboarding" title={displayName}>
                  {isOrganization ? (
                    <Building2 className="size-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <User className="size-4 shrink-0" aria-hidden="true" />
                  )}
                  <span className="hidden truncate sm:inline">{displayName}</span>
                  <span className="sr-only sm:hidden">{displayName}</span>
                </Link>
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleSignOut}
                disabled={signingOut}
                aria-label={t('nav.signOut')}
                className="min-h-10 px-2.5 sm:px-3"
              >
                <LogOut className="size-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">{t('nav.signOut')}</span>
              </Button>
            </div>
          )}

          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
