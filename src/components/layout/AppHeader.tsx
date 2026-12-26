import * as React from 'react';
import { Building2, HeartHandshake, LogOut, Plus, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LanguageSwitcher } from '@/components/language-switcher';
import { ThemeToggle } from '@/components/theme-toggle';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { useUnreadMessages } from '@/hooks/useUnreadMessages';
import { cn } from '@/lib/utils';

export function AppHeader() {
  const { t } = useTranslation();
  const { user, profile, loading, signOut } = useAuth();
  const { unreadCount } = useUnreadMessages();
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

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'inline-flex min-h-9 items-center rounded-md px-3 py-1.5 md:px-2 lg:px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
      isActive
        ? 'bg-accent text-accent-foreground font-semibold'
        : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
    );

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-4 md:gap-2 lg:gap-6">
          <Link
            to="/"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-md text-lg font-bold tracking-tight text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9"
          >
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
              <HeartHandshake className="size-4" aria-hidden="true" />
            </span>
            <span>{t('app.name')}</span>
          </Link>

          <nav
            aria-label={t('nav.primaryNavLabel')}
            className="hidden items-center gap-1 md:flex"
          >
            <NavLink to="/" end className={navLinkClass}>
              {t('nav.home')}
            </NavLink>
            <NavLink to="/browse" className={navLinkClass}>
              {t('nav.browse')}
            </NavLink>
            <NavLink
              to="/messages"
              className={navLinkClass}
              aria-label={
                user && unreadCount > 0
                  ? t('nav.messagesWithUnread', { count: unreadCount })
                  : undefined
              }
            >
              <span className="inline-flex items-center gap-1.5">
                <span>{t('nav.messages')}</span>
                {user && unreadCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold leading-none text-primary-foreground"
                  >
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </span>
            </NavLink>
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2 md:gap-1.5 lg:gap-2">
          <Button asChild size="sm" className="hidden min-h-9 px-3.5 font-semibold md:inline-flex">
            <Link to="/post">
              <Plus className="size-4" aria-hidden="true" />
              <span>{t('nav.post')}</span>
            </Link>
          </Button>

          {!loading && !user && (
            <nav
              aria-label={t('nav.accountNavLabel')}
              className="hidden items-center gap-1.5 md:flex"
            >
              <Button asChild variant="ghost" size="sm" className="min-h-9 px-3">
                <Link to="/login">{t('nav.login')}</Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="min-h-9 px-3">
                <Link to="/signup">{t('nav.signup')}</Link>
              </Button>
            </nav>
          )}

          {!loading && user && (
            <div className="hidden items-center gap-1.5 md:flex">
              <Button
                asChild
                variant="outline"
                size="sm"
                className="min-h-9 max-w-28 px-2.5 lg:max-w-44 lg:px-3"
              >
                <Link to="/dashboard" title={displayName}>
                  {profile?.avatar_url ? (
                    <img
                      src={profile.avatar_url}
                      alt=""
                      className="size-5 shrink-0 rounded-full object-cover"
                    />
                  ) : isOrganization ? (
                    <Building2 className="size-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <User className="size-4 shrink-0" aria-hidden="true" />
                  )}
                  <span className="truncate">{displayName}</span>
                </Link>
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleSignOut}
                disabled={signingOut}
                aria-label={t('nav.signOut')}
                className="min-h-9 px-2.5 lg:px-3"
              >
                <LogOut className="size-4 shrink-0" aria-hidden="true" />
                <span className="hidden lg:inline">{t('nav.signOut')}</span>
              </Button>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </div>
      </div>
    </header>
  );
}
