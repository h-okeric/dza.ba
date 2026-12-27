import * as React from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  Gift,
  Globe,
  HandHelping,
  HeartHandshake,
  MapPin,
  MessageSquare,
  Package,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  User,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { getListingStatusBadgeClasses } from '@/lib/badge-styles';

interface HomeLocationState {
  accountDeleted?: boolean;
}

export function HomePage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const locationState = (location.state as HomeLocationState | null) ?? null;
  const [showAccountDeleted, setShowAccountDeleted] = React.useState<boolean>(() =>
    Boolean(locationState?.accountDeleted),
  );

  React.useEffect(() => {
    if (locationState?.accountDeleted) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [locationState?.accountDeleted, location.pathname, navigate]);

  const steps = [
    {
      number: '01',
      icon: Plus,
      title: t('home.howItWorks.steps.post.title'),
      description: t('home.howItWorks.steps.post.description'),
    },
    {
      number: '02',
      icon: SlidersHorizontal,
      title: t('home.howItWorks.steps.filter.title'),
      description: t('home.howItWorks.steps.filter.description'),
    },
    {
      number: '03',
      icon: MessageSquare,
      title: t('home.howItWorks.steps.connect.title'),
      description: t('home.howItWorks.steps.connect.description'),
    },
  ] as const;

  const features = [
    {
      icon: Package,
      title: t('home.features.items.goodsServices.title'),
      description: t('home.features.items.goodsServices.description'),
    },
    {
      icon: Users,
      title: t('home.features.items.individualsOrgs.title'),
      description: t('home.features.items.individualsOrgs.description'),
    },
    {
      icon: MapPin,
      title: t('home.features.items.bihRegions.title'),
      description: t('home.features.items.bihRegions.description'),
    },
    {
      icon: ShieldCheck,
      title: t('home.features.items.privacyFree.title'),
      description: t('home.features.items.privacyFree.description'),
    },
  ] as const;

  return (
    <div className="flex flex-col">
      {showAccountDeleted && (
        <div className="mx-auto w-full max-w-6xl px-4 pt-5 sm:px-6">
          <Alert variant="success" role="status" className="items-start">
            <CheckCircle2 aria-hidden="true" />
            <div className="flex-1">
              <AlertTitle>{t('home.accountDeletedTitle')}</AlertTitle>
              <AlertDescription>{t('home.accountDeletedDescription')}</AlertDescription>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setShowAccountDeleted(false)}
              aria-label={t('home.dismissNotice')}
              className="-mt-1 -mr-1 min-h-11 min-w-11 shrink-0 sm:min-h-8 sm:min-w-8"
            >
              <X className="size-4" aria-hidden="true" />
            </Button>
          </Alert>
        </div>
      )}

      {/* Hero Section */}
      <section className="border-b border-border bg-gradient-to-b from-accent/40 via-background to-background">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:py-20">
          <div className="flex flex-col items-start gap-5 lg:col-span-6">
            <Badge variant="offer" className="px-3 py-1 text-xs whitespace-normal text-left">
              <HeartHandshake className="shrink-0" aria-hidden="true" />
              <span>{t('app.ethosBadge')}</span>
            </Badge>

            <div className="space-y-4">
              <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                {t('home.title')}
              </h1>
              <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
                {t('home.subtitle')}
              </p>
              <p className="text-sm font-semibold text-primary">{t('app.tagline')}</p>
            </div>

            <div className="flex w-full flex-col gap-3 pt-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
              <Button asChild size="lg" className="w-full sm:w-auto">
                <Link to="/browse">
                  <span>{t('home.browseCta')}</span>
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
                <Link to="/post">
                  <Plus aria-hidden="true" />
                  <span>{t('home.postCta')}</span>
                </Link>
              </Button>
            </div>
          </div>

          {/* Visual Offer vs Need Preview Cards */}
          <div aria-labelledby="hero-preview-heading" className="space-y-4 lg:col-span-6">
            <div className="space-y-1">
              <h2
                id="hero-preview-heading"
                className="text-base font-bold tracking-tight text-foreground sm:text-lg"
              >
                {t('home.previewHeading')}
              </h2>
              <p className="text-sm text-muted-foreground">{t('home.previewDescription')}</p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
              <Card className="gap-4 py-5 transition-shadow hover:shadow-sm">
                <CardHeader className="gap-2.5 px-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="offer">
                      <Gift aria-hidden="true" />
                      <span>{t('listings.types.offer')}</span>
                    </Badge>
                    <Badge variant="secondary">
                      <Package aria-hidden="true" />
                      <span>{t('listings.kinds.goods')}</span>
                    </Badge>
                    <Badge
                      variant="outline"
                      className={getListingStatusBadgeClasses('active')}
                    >
                      {t('listings.statuses.active')}
                    </Badge>
                  </div>
                  <CardTitle className="text-base">{t('home.samples.offerTitle')}</CardTitle>
                </CardHeader>
                <CardContent className="px-5">
                  <CardDescription>{t('home.samples.offerDescription')}</CardDescription>
                </CardContent>
                <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 pt-3.5 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>{t('home.samples.offerLocation')}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <User className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>{t('listings.accountTypes.individual')}</span>
                  </span>
                </CardFooter>
              </Card>

              <Card className="gap-4 py-5 transition-shadow hover:shadow-sm">
                <CardHeader className="gap-2.5 px-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="need">
                      <HandHelping aria-hidden="true" />
                      <span>{t('listings.types.need')}</span>
                    </Badge>
                    <Badge variant="secondary">
                      <Wrench aria-hidden="true" />
                      <span>{t('listings.kinds.service')}</span>
                    </Badge>
                    <Badge variant="outline">
                      <Globe aria-hidden="true" />
                      <span>{t('listings.onlineRemote')}</span>
                    </Badge>
                  </div>
                  <CardTitle className="text-base">{t('home.samples.needTitle')}</CardTitle>
                </CardHeader>
                <CardContent className="px-5">
                  <CardDescription>{t('home.samples.needDescription')}</CardDescription>
                </CardContent>
                <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 pt-3.5 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>{t('home.samples.needLocation')}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-offer-foreground">
                    <Building2 className="size-3.5 shrink-0" aria-hidden="true" />
                    <BadgeCheck className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                    <span>{t('listings.verifiedOrg')}</span>
                  </span>
                </CardFooter>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* How dza.ba Works */}
      <section aria-labelledby="how-it-works-heading" className="py-12 sm:py-16">
        <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6">
          <div className="max-w-2xl space-y-2">
            <h2
              id="how-it-works-heading"
              className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
            >
              {t('home.howItWorks.heading')}
            </h2>
            <p className="text-base leading-relaxed text-muted-foreground">
              {t('home.howItWorks.subtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <Card key={step.number} className="gap-4 py-6">
                  <CardHeader className="gap-3">
                    <div className="flex items-center justify-between">
                      <span className="flex size-10 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                        <Icon className="size-5" aria-hidden="true" />
                      </span>
                      <span
                        aria-hidden="true"
                        className="text-sm font-bold tracking-wider text-muted-foreground"
                      >
                        {step.number}
                      </span>
                    </div>
                    <CardTitle>{step.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription>{step.description}</CardDescription>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Built for Everyone in BiH */}
      <section
        aria-labelledby="features-heading"
        className="border-t border-border bg-muted/25 py-12 sm:py-16"
      >
        <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6">
          <div className="max-w-2xl space-y-2">
            <h2
              id="features-heading"
              className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
            >
              {t('home.features.heading')}
            </h2>
            <p className="text-base leading-relaxed text-muted-foreground">
              {t('home.features.subtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card key={feature.title} className="gap-3 py-6">
                  <CardHeader className="flex-row items-start gap-4 space-y-0">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <div className="space-y-1.5">
                      <CardTitle>{feature.title}</CardTitle>
                      <CardDescription>{feature.description}</CardDescription>
                    </div>
                  </CardHeader>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom CTA Band */}
      <section aria-labelledby="cta-band-heading" className="border-t border-border py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-offer-border bg-offer-bg/60 p-6 sm:p-8 lg:flex-row lg:items-center lg:p-10">
            <div className="max-w-2xl space-y-2">
              <h2
                id="cta-band-heading"
                className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
              >
                {t('home.ctaBand.heading')}
              </h2>
              <p className="text-base leading-relaxed text-muted-foreground">
                {t('home.ctaBand.description')}
              </p>
            </div>

            <div className="flex w-full shrink-0 flex-col gap-3 sm:w-auto sm:flex-row">
              <Button asChild size="lg" className="w-full sm:w-auto">
                <Link to={user ? '/post' : '/signup'}>
                  <span>{user ? t('home.ctaBand.postButton') : t('home.ctaBand.signupButton')}</span>
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="w-full bg-background sm:w-auto">
                <Link to="/browse">{t('home.ctaBand.browseButton')}</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
