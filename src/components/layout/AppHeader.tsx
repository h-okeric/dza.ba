import * as React from 'react';
import { LogOut, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { BrandMark } from '@/components/icons/BrandMark';
import { LanguageSwitcher } from '@/components/language-switcher';
import { ThemeToggle } from '@/components/theme-toggle';
import { Button } from '@/components/ui/button';
import { ProfileAvatar } from '@/components/ui/profile-avatar';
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
      'inline-flex min-h-9 items-center rounded-[4px] px-2.5 py-1.5 text-sm font-semibold transition-colors duration-150 ease-out outline-none focus-visible:ring-2 focus-visible:ring-ring',
      isActive
        ? 'text-primary underline decoration-primary underline-offset-8'
        : 'text-foreground hover:text-primary',
    );

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 md:h-[72px] lg:px-8">
        {/* dza.ba Rectangular Ink-Stamp Wordmark */}
        <Link
          to="/"
          aria-label={t('app.name')}
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-[4px] border-[1.5px] border-primary bg-card py-1 pl-1.5 pr-2.5 font-heading text-xl font-bold leading-none tracking-tight text-foreground transition-colors duration-150 ease-out hover:bg-secondary outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9"
        >
          <BrandMark className="size-6 rounded-[3px]" iconClassName="size-4" />
          <span>{t('app.name')}</span>
        </Link>

        {/* Right-Aligned Navigation & Utility Controls */}
        <div className="flex shrink-0 items-center gap-2 md:gap-3 lg:gap-4">
          <nav
            aria-label={t('nav.primaryNavLabel')}
            className="hidden items-center gap-2 md:flex lg:gap-3"
          >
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
                    className="inline-flex items-center gap-1"
                  >
                    <span className="inline-block size-2 rounded-full bg-primary" />
                    <span className="text-xs font-semibold tabular-nums text-primary">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  </span>
                )}
              </span>
            </NavLink>

            <Button asChild size="sm" className="min-h-10 px-3.5 text-sm font-semibold">
              <Link to="/post">
                <Plus className="size-4" aria-hidden="true" />
                <span>{t('nav.postListing')}</span>
              </Link>
            </Button>
          </nav>

          <div
            className="hidden h-5 w-px bg-border md:block"
            aria-hidden="true"
          />

          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>

          {!loading && !user && (
            <Button
              asChild
              variant="outline"
              size="sm"
              className="hidden min-h-10 px-3.5 text-sm font-semibold md:inline-flex"
            >
              <Link to="/login">{t('nav.login')}</Link>
            </Button>
          )}

          {!loading && user && (
            <div className="hidden items-center gap-1.5 md:flex">
              <Button
                asChild
                variant="outline"
                size="sm"
                className="min-h-10 max-w-32 px-2.5 lg:max-w-44 lg:px-3"
              >
                <Link to="/dashboard" title={displayName}>
                  <ProfileAvatar
                    src={profile?.avatar_url}
                    alt=""
                    isOrganization={isOrganization}
                    className="size-5 rounded-[4px]"
                    iconClassName="size-4"
                    bareFallback
                  />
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
                className="min-h-10 px-2.5 text-muted-foreground hover:text-foreground"
              >
                <LogOut className="size-4 shrink-0" aria-hidden="true" />
                <span className="hidden lg:inline">{t('nav.signOut')}</span>
              </Button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
