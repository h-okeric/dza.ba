import * as React from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  Building2,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Globe,
  Info,
  LayoutGrid,
  Loader2,
  Lock,
  LogIn,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  RefreshCw,
  User,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ListingCard } from '@/components/listings/ListingCard';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import type { DirectContactChannel } from '@/lib/contact-links';
import { getSafeExternalUrl } from '@/lib/listing-detail';
import type { FeedListing } from '@/lib/listings-feed';
import { fetchProfileContacts } from '@/lib/messages';
import {
  buildProfileContactLinks,
  fetchPublicProfile,
} from '@/lib/profiles';
import { isSupabaseConfigured } from '@/lib/supabase';
import type { Profile, ProfileContacts } from '@/types/database';

function formatMemberSince(isoDate: string, language: string): string {
  const timestamp = Date.parse(isoDate);
  if (Number.isNaN(timestamp)) {
    return '';
  }

  const locale = language.startsWith('bs') ? 'bs-BA' : 'en-GB';
  try {
    return new Intl.DateTimeFormat(locale, {
      month: 'long',
      year: 'numeric',
    }).format(new Date(timestamp));
  } catch {
    return String(new Date(timestamp).getFullYear());
  }
}

function getContactChannelIcon(channel: DirectContactChannel) {
  switch (channel) {
    case 'phone':
      return <Phone className="size-4 shrink-0" aria-hidden="true" />;
    case 'whatsapp':
    case 'viber':
      return <MessageCircle className="size-4 shrink-0" aria-hidden="true" />;
    case 'email':
      return <Mail className="size-4 shrink-0" aria-hidden="true" />;
  }
}

function PublicProfileSkeleton() {
  return (
    <div
      className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-10"
      aria-busy="true"
    >
      <div className="h-5 w-32 animate-pulse rounded bg-muted" />
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="size-20 shrink-0 animate-pulse rounded-full bg-muted" />
          <div className="flex-1 space-y-2.5">
            <div className="h-7 w-56 animate-pulse rounded bg-muted" />
            <div className="h-5 w-36 animate-pulse rounded-full bg-muted" />
            <div className="h-4 w-48 animate-pulse rounded bg-muted" />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="h-72 animate-pulse rounded-xl border border-border bg-card" />
          <div className="h-72 animate-pulse rounded-xl border border-border bg-card" />
        </div>
        <div className="space-y-4">
          <div className="h-36 animate-pulse rounded-xl border border-border bg-card" />
          <div className="h-48 animate-pulse rounded-xl border border-border bg-card" />
        </div>
      </div>
    </div>
  );
}

export function PublicProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { t, i18n } = useTranslation(['profile', 'listings', 'common']);
  const { user } = useAuth();
  const location = useLocation();

  const [profile, setProfile] = React.useState<Profile | null>(null);
  const [listings, setListings] = React.useState<FeedListing[]>([]);
  const [fulfilledCount, setFulfilledCount] = React.useState<number>(0);
  const [isLoading, setIsLoading] = React.useState(true);
  const [notFound, setNotFound] = React.useState(false);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = React.useState(0);

  // Logged-in-only direct contacts
  const [contactsState, setContactsState] = React.useState<{
    key: string | null;
    contacts: ProfileContacts | null;
  }>({
    key: null,
    contacts: null,
  });

  React.useEffect(() => {
    let isMounted = true;

    const loadProfile = async () => {
      setIsLoading(true);
      setLoadError(null);
      setNotFound(false);

      const result = await fetchPublicProfile(id);
      if (!isMounted) {
        return;
      }

      setProfile(result.profile);
      setListings(result.listings);
      setFulfilledCount(result.fulfilledCount);
      setNotFound(result.notFound);
      setLoadError(result.error);
      setIsLoading(false);
    };

    void loadProfile();

    return () => {
      isMounted = false;
    };
  }, [id, reloadNonce]);

  const contactsTargetKey =
    user && profile && isSupabaseConfigured ? `${profile.id}:${user.id}` : null;

  React.useEffect(() => {
    if (!contactsTargetKey || !profile) {
      return;
    }

    let isMounted = true;

    const loadContacts = async () => {
      const result = await fetchProfileContacts(profile.id);
      if (!isMounted) {
        return;
      }
      setContactsState({ key: contactsTargetKey, contacts: result });
    };

    void loadContacts();

    return () => {
      isMounted = false;
    };
  }, [contactsTargetKey, profile]);

  if (!isSupabaseConfigured) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
        <Link
          to="/browse"
          className="inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>{t('profile:public.backToBrowse')}</span>
        </Link>

        <Alert variant="info">
          <Info aria-hidden="true" />
          <div>
            <AlertTitle>{t('profile:public.notConfigured.title')}</AlertTitle>
            <AlertDescription>
              {t('profile:public.notConfigured.description')}
            </AlertDescription>
          </div>
        </Alert>
      </div>
    );
  }

  if (isLoading) {
    return <PublicProfileSkeleton />;
  }

  if (notFound || (!loadError && !profile)) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6 sm:py-16">
        <Card className="text-center">
          <CardHeader className="items-center gap-3">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <User className="size-7" aria-hidden="true" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {t('profile:public.notFound.title')}
            </h1>
            <CardDescription className="max-w-md text-sm sm:text-base">
              {t('profile:public.notFound.description')}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <Button asChild size="lg">
              <Link to="/browse">
                <ArrowLeft aria-hidden="true" />
                <span>{t('profile:public.backToBrowse')}</span>
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loadError || !profile) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
        <Link
          to="/browse"
          className="inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>{t('profile:public.backToBrowse')}</span>
        </Link>

        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <AlertTitle>{t('profile:public.error.title')}</AlertTitle>
              <AlertDescription>
                {t('profile:public.error.description')}
              </AlertDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="min-h-11 shrink-0 self-start sm:min-h-9 sm:self-center"
            >
              <RefreshCw aria-hidden="true" />
              <span>{t('profile:public.error.retry')}</span>
            </Button>
          </div>
        </Alert>
      </div>
    );
  }

  const isOwnProfile = Boolean(user && user.id === profile.id);
  const isOrganization = profile.account_type === 'organization';
  const isVerifiedOrg = isOrganization && Boolean(profile.is_verified);
  const memberSinceText = formatMemberSince(profile.created_at, i18n.language);
  const regionLabel = profile.default_region
    ? t(`common:regions.${profile.default_region}`)
    : null;
  const locationText =
    profile.default_city && regionLabel
      ? `${profile.default_city}, ${regionLabel}`
      : regionLabel;
  const safeWebsiteUrl = getSafeExternalUrl(profile.website_url);

  const isLoadingContacts =
    Boolean(contactsTargetKey) && contactsState.key !== contactsTargetKey;
  const profileContacts =
    contactsTargetKey && contactsState.key === contactsTargetKey
      ? contactsState.contacts
      : null;
  const contactLinks = user ? buildProfileContactLinks(profileContacts) : [];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
      <div>
        <Link
          to="/browse"
          className="inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>{t('profile:public.backToBrowse')}</span>
        </Link>
      </div>

      {/* Profile Header Card */}
      <Card>
        <CardContent className="p-5 sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              {profile.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={profile.display_name}
                  className="size-20 shrink-0 rounded-full border border-border object-cover shadow-xs"
                />
              ) : (
                <span className="flex size-20 shrink-0 items-center justify-center rounded-full border border-border bg-secondary text-secondary-foreground shadow-xs">
                  {isOrganization ? (
                    <Building2 className="size-9" aria-hidden="true" />
                  ) : (
                    <User className="size-9" aria-hidden="true" />
                  )}
                </span>
              )}

              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                    {profile.display_name}
                  </h1>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">
                    {isOrganization ? (
                      <Building2 aria-hidden="true" />
                    ) : (
                      <User aria-hidden="true" />
                    )}
                    <span>
                      {t(`common:listings.accountTypes.${profile.account_type}`)}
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

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground sm:text-sm">
                  {memberSinceText && (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {t('profile:public.memberSince', {
                          date: memberSinceText,
                        })}
                      </span>
                    </span>
                  )}

                  {locationText && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>{locationText}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            {isOwnProfile && (
              <div className="flex flex-wrap gap-2 sm:shrink-0">
                <Button asChild variant="outline" className="min-h-11 sm:min-h-9">
                  <Link to="/dashboard?tab=settings">
                    <Pencil aria-hidden="true" />
                    <span>{t('profile:public.editProfile')}</span>
                  </Link>
                </Button>
                <Button asChild className="min-h-11 sm:min-h-9">
                  <Link to="/dashboard">
                    <LayoutGrid aria-hidden="true" />
                    <span>{t('profile:public.manageDashboard')}</span>
                  </Link>
                </Button>
              </div>
            )}
          </div>

          {isOrganization && !isVerifiedOrg && (
            <Alert variant="info" className="mt-5">
              <Info aria-hidden="true" />
              <AlertDescription>
                {t('profile:public.unverifiedNotice')}
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Main 2-column content */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start lg:gap-8">
        {/* Left: Bio + Active & Reserved Listings */}
        <div className="min-w-0 space-y-6">
          {profile.bio && (
            <Card>
              <CardHeader className="pb-2.5">
                <h2 className="text-base font-semibold tracking-tight text-foreground">
                  {t('profile:public.aboutHeading')}
                </h2>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/90 sm:text-base">
                  {profile.bio}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Active & Reserved Listings */}
          <section aria-labelledby="profile-listings-heading" className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2
                id="profile-listings-heading"
                className="text-xl font-bold tracking-tight text-foreground"
              >
                {t('profile:public.listings.heading')}
              </h2>
              <span className="text-sm text-muted-foreground">
                {t('profile:public.listings.count', { count: listings.length })}
              </span>
            </div>

            {listings.length > 0 ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {listings.map((item) => (
                  <ListingCard key={item.id} listing={item} />
                ))}
              </div>
            ) : (
              <Card className="text-center">
                <CardHeader className="items-center gap-2">
                  <span className="flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                    <LayoutGrid className="size-6" aria-hidden="true" />
                  </span>
                  <h3 className="text-base font-semibold text-foreground">
                    {t('profile:public.listings.emptyTitle')}
                  </h3>
                  <CardDescription className="max-w-sm">
                    {t('profile:public.listings.emptyDescription')}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex justify-center">
                  <Button asChild variant="outline">
                    <Link to="/browse">
                      {t('profile:public.listings.browseAllCta')}
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            )}
          </section>
        </div>

        {/* Right Sidebar: Community Summary, Org Details, Direct Contacts */}
        <aside className="space-y-5 lg:sticky lg:top-24">
          {/* Community Summary */}
          <Card>
            <CardHeader className="pb-3">
              <h2 className="text-base font-semibold tracking-tight text-foreground">
                {t('profile:public.stats.heading')}
              </h2>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-border bg-muted/40 p-3 text-center">
                <p className="text-2xl font-bold tracking-tight text-foreground">
                  {listings.length}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {t('profile:public.stats.activeListings')}
                </p>
              </div>
              <div className="rounded-lg border border-offer-border/60 bg-offer-bg/40 p-3 text-center">
                <p className="inline-flex items-center justify-center gap-1 text-2xl font-bold tracking-tight text-offer-foreground">
                  <CheckCircle2 className="size-4 text-offer" aria-hidden="true" />
                  <span>{fulfilledCount}</span>
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {t('profile:public.stats.fulfilledExchanges')}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Organization Details */}
          {isOrganization &&
            (profile.org_type || profile.address || safeWebsiteUrl) && (
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2">
                    <Building2 className="size-4 text-primary" aria-hidden="true" />
                    <h2 className="text-base font-semibold tracking-tight text-foreground">
                      {t('profile:public.organizationDetailsHeading')}
                    </h2>
                  </div>
                </CardHeader>
                <CardContent>
                  <dl className="space-y-3 text-sm">
                    {profile.org_type && (
                      <div>
                        <dt className="text-xs font-medium text-muted-foreground">
                          {t('profile:public.orgType')}
                        </dt>
                        <dd className="mt-0.5 font-medium text-foreground">
                          {t(`common:orgTypes.${profile.org_type}`)}
                        </dd>
                      </div>
                    )}

                    {profile.address && (
                      <div>
                        <dt className="text-xs font-medium text-muted-foreground">
                          {t('profile:public.address')}
                        </dt>
                        <dd className="mt-0.5 font-medium text-foreground">
                          {profile.address}
                        </dd>
                      </div>
                    )}

                    {safeWebsiteUrl && (
                      <div>
                        <dt className="text-xs font-medium text-muted-foreground">
                          {t('profile:public.website')}
                        </dt>
                        <dd className="mt-0.5 min-w-0 truncate">
                          <a
                            href={safeWebsiteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-11 items-center gap-1.5 font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0"
                          >
                            <Globe className="size-3.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">
                              {safeWebsiteUrl.replace(/^https?:\/\//i, '')}
                            </span>
                            <ExternalLink
                              className="size-3 shrink-0"
                              aria-hidden="true"
                            />
                          </a>
                        </dd>
                      </div>
                    )}
                  </dl>
                </CardContent>
              </Card>
            )}

          {/* Direct Contact Channels (Privacy-Gated) */}
          {!user ? (
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <Lock className="size-4 text-primary" aria-hidden="true" />
                  <h2 className="text-base font-semibold tracking-tight text-foreground">
                    {t('profile:public.contacts.guestTitle')}
                  </h2>
                </div>
                <CardDescription>
                  {t('profile:public.contacts.guestDescription')}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button asChild size="lg" className="w-full">
                  <Link to="/login" state={{ from: location }}>
                    <LogIn aria-hidden="true" />
                    <span>{t('profile:public.contacts.signInCta')}</span>
                  </Link>
                </Button>
                <p className="text-center text-xs text-muted-foreground">
                  {t('profile:public.contacts.noAccountPrompt')}{' '}
                  <Link
                    to="/signup"
                    className="font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {t('profile:public.contacts.createAccountLink')}
                  </Link>
                </p>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader className="pb-3">
                <h2 className="text-base font-semibold tracking-tight text-foreground">
                  {t('profile:public.contacts.heading')}
                </h2>
                <CardDescription>
                  {t('profile:public.contacts.description')}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoadingContacts ? (
                  <div
                    className="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border bg-muted/40 px-4 py-2.5 text-sm text-muted-foreground"
                    aria-busy="true"
                  >
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  </div>
                ) : contactLinks.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    {contactLinks.map((contact) => (
                      <Button
                        key={contact.channel}
                        asChild
                        variant="outline"
                        className="min-h-11 w-full justify-between gap-2 px-3.5 text-left"
                      >
                        <a
                          href={contact.href}
                          target={contact.isExternalHttp ? '_blank' : undefined}
                          rel={
                            contact.isExternalHttp
                              ? 'noopener noreferrer'
                              : undefined
                          }
                        >
                          <span className="inline-flex min-w-0 items-center gap-2">
                            {getContactChannelIcon(contact.channel)}
                            <span className="shrink-0 font-medium">
                              {t(
                                `profile:public.contacts.channels.${contact.channel}`,
                              )}
                            </span>
                            <span className="truncate text-xs font-normal text-muted-foreground">
                              {contact.displayValue}
                            </span>
                          </span>
                          {contact.isExternalHttp && (
                            <ExternalLink
                              className="size-3.5 shrink-0 text-muted-foreground"
                              aria-hidden="true"
                            />
                          )}
                        </a>
                      </Button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {t('profile:public.contacts.noneConfigured')}
                  </p>
                )}
              </CardContent>
            </Card>
          )}
        </aside>
      </div>
    </div>
  );
}
