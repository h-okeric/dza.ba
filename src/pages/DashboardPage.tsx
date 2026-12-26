import * as React from 'react';
import {
  BadgeCheck,
  Bookmark,
  Building2,
  ExternalLink,
  Info,
  LayoutGrid,
  Loader2,
  LogOut,
  Plus,
  Settings,
  User,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { MyListingsTab } from '@/components/dashboard/MyListingsTab';
import { ProfileSettingsTab } from '@/components/dashboard/ProfileSettingsTab';
import { SavedListingsTab } from '@/components/dashboard/SavedListingsTab';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { isSupabaseConfigured } from '@/lib/supabase';
import { cn } from '@/lib/utils';

type DashboardTab = 'listings' | 'saved' | 'settings';

const DASHBOARD_TABS: readonly DashboardTab[] = [
  'listings',
  'saved',
  'settings',
];

function parseTabParam(raw: string | null): DashboardTab {
  if (raw === 'saved' || raw === 'settings' || raw === 'listings') {
    return raw;
  }
  return 'listings';
}

export function DashboardPage() {
  const { t } = useTranslation(['profile', 'common']);
  const { user, profile, signOut } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = React.useState(false);

  const tabButtonRefs = React.useRef<Record<DashboardTab, HTMLButtonElement | null>>({
    listings: null,
    saved: null,
    settings: null,
  });

  const activeTab = parseTabParam(searchParams.get('tab'));

  const handleSelectTab = (nextTab: DashboardTab) => {
    const nextParams = new URLSearchParams(searchParams);
    if (nextTab === 'listings') {
      nextParams.delete('tab');
    } else {
      nextParams.set('tab', nextTab);
    }
    setSearchParams(nextParams);
  };

  const handleTabKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % DASHBOARD_TABS.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + DASHBOARD_TABS.length) % DASHBOARD_TABS.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = DASHBOARD_TABS.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const targetTab = DASHBOARD_TABS[nextIndex];
      handleSelectTab(targetTab);
      tabButtonRefs.current[targetTab]?.focus();
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      navigate('/', { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  const displayName =
    profile?.display_name ??
    (typeof user?.user_metadata?.display_name === 'string' &&
    user.user_metadata.display_name
      ? user.user_metadata.display_name
      : user?.email ?? t('profile:dashboard.title'));

  const accountType =
    profile?.account_type ??
    (user?.user_metadata?.account_type === 'organization'
      ? 'organization'
      : 'individual');
  const isOrganization = accountType === 'organization';
  const isVerifiedOrg = isOrganization && Boolean(profile?.is_verified);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
      {/* Dashboard Header Card */}
      <Card>
        <CardContent className="p-5 sm:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-4">
              {profile?.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={displayName}
                  className="size-16 shrink-0 rounded-full border border-border object-cover shadow-xs"
                />
              ) : (
                <span className="flex size-16 shrink-0 items-center justify-center rounded-full border border-border bg-secondary text-secondary-foreground">
                  {isOrganization ? (
                    <Building2 className="size-7" aria-hidden="true" />
                  ) : (
                    <User className="size-7" aria-hidden="true" />
                  )}
                </span>
              )}

              <div className="min-w-0 space-y-1.5">
                <h1 className="truncate text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  {displayName}
                </h1>

                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">
                    {isOrganization ? (
                      <Building2 aria-hidden="true" />
                    ) : (
                      <User aria-hidden="true" />
                    )}
                    <span>
                      {t(`common:listings.accountTypes.${accountType}`)}
                    </span>
                  </Badge>

                  {isOrganization &&
                    (isVerifiedOrg ? (
                      <Badge variant="offer">
                        <BadgeCheck aria-hidden="true" />
                        <span>{t('common:listings.verifiedOrg')}</span>
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="border-border bg-muted/60 text-muted-foreground"
                      >
                        <Info aria-hidden="true" />
                        <span>{t('common:listings.unverifiedOrg')}</span>
                      </Badge>
                    ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {user && (
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="min-h-11 sm:min-h-9"
                >
                  <Link to={`/profiles/${user.id}`}>
                    <ExternalLink aria-hidden="true" />
                    <span>{t('profile:dashboard.viewPublicProfile')}</span>
                  </Link>
                </Button>
              )}

              <Button asChild size="sm" className="min-h-11 sm:min-h-9">
                <Link to="/post">
                  <Plus aria-hidden="true" />
                  <span>{t('profile:dashboard.postListing')}</span>
                </Link>
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => void handleSignOut()}
                disabled={signingOut}
                className="min-h-11 text-muted-foreground hover:text-foreground sm:min-h-9"
              >
                {signingOut ? (
                  <Loader2 className="animate-spin" aria-hidden="true" />
                ) : (
                  <LogOut aria-hidden="true" />
                )}
                <span>
                  {signingOut
                    ? t('profile:dashboard.signingOut')
                    : t('profile:dashboard.signOut')}
                </span>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {!isSupabaseConfigured && (
        <Alert variant="info">
          <Info aria-hidden="true" />
          <div>
            <AlertTitle>{t('profile:dashboard.notConfigured.title')}</AlertTitle>
            <AlertDescription>
              {t('profile:dashboard.notConfigured.description')}
            </AlertDescription>
          </div>
        </Alert>
      )}

      {/* Accessible Tablist */}
      <div
        role="tablist"
        aria-label={t('profile:dashboard.tabsLabel')}
        className="flex flex-wrap gap-1.5 border-b border-border pb-2"
      >
        {DASHBOARD_TABS.map((tab, index) => {
          const isSelected = activeTab === tab;
          const Icon =
            tab === 'listings'
              ? LayoutGrid
              : tab === 'saved'
                ? Bookmark
                : Settings;

          return (
            <button
              key={tab}
              ref={(el) => {
                tabButtonRefs.current[tab] = el;
              }}
              type="button"
              role="tab"
              id={`dashboard-tab-${tab}`}
              aria-selected={isSelected}
              aria-controls={`dashboard-panel-${tab}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => handleSelectTab(tab)}
              onKeyDown={(e) => handleTabKeyDown(e, index)}
              className={cn(
                'inline-flex min-h-11 items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors sm:min-h-10',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                isSelected
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:bg-accent hover:text-foreground',
              )}
            >
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              <span>{t(`profile:dashboard.tabs.${tab}`)}</span>
            </button>
          );
        })}
      </div>

      {/* Active Tab Panel */}
      <div
        role="tabpanel"
        id={`dashboard-panel-${activeTab}`}
        aria-labelledby={`dashboard-tab-${activeTab}`}
        tabIndex={0}
        className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <h2 className="sr-only">{t(`profile:dashboard.tabs.${activeTab}`)}</h2>
        {activeTab === 'listings' && <MyListingsTab />}
        {activeTab === 'saved' && <SavedListingsTab />}
        {activeTab === 'settings' && <ProfileSettingsTab />}
      </div>
    </div>
  );
}
