import {
  ArrowRight,
  Building2,
  Gift,
  HandHelping,
  HeartHandshake,
  MapPin,
  Package,
  User,
  Wrench,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ScaffoldHeader } from '@/components/scaffold-header';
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

export function HomePage() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <ScaffoldHeader />

      <main className="mx-auto flex max-w-5xl flex-col gap-10 px-4 py-10 sm:px-6 sm:py-14">
        <section className="flex flex-col items-start gap-5">
          <Badge variant="offer" className="px-3 py-1 text-xs">
            <HeartHandshake aria-hidden="true" />
            <span>{t('app.ethosBadge')}</span>
          </Badge>

          <div className="max-w-2xl space-y-3">
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
              {t('home.title')}
            </h1>
            <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
              {t('home.subtitle')}
            </p>
            <p className="text-sm font-medium text-primary">{t('app.tagline')}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button asChild size="lg">
              <Link to="/browse">
                <span>{t('home.browseCta')}</span>
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </section>

        <section aria-labelledby="preview-heading" className="space-y-4">
          <div className="space-y-1">
            <h2
              id="preview-heading"
              className="text-xl font-bold tracking-tight text-foreground sm:text-2xl"
            >
              {t('home.previewHeading')}
            </h2>
            <p className="text-sm text-muted-foreground sm:text-base">
              {t('home.previewDescription')}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Card>
              <CardHeader className="gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="offer">
                    <Gift aria-hidden="true" />
                    <span>{t('listings.types.offer')}</span>
                  </Badge>
                  <Badge variant="secondary">
                    <Package aria-hidden="true" />
                    <span>{t('listings.kinds.goods')}</span>
                  </Badge>
                  <Badge variant="outline">{t('listings.statuses.active')}</Badge>
                </div>
                <CardTitle>{t('home.samples.offerTitle')}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>{t('home.samples.offerDescription')}</CardDescription>
              </CardContent>
              <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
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

            <Card>
              <CardHeader className="gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="need">
                    <HandHelping aria-hidden="true" />
                    <span>{t('listings.types.need')}</span>
                  </Badge>
                  <Badge variant="secondary">
                    <Wrench aria-hidden="true" />
                    <span>{t('listings.kinds.service')}</span>
                  </Badge>
                  <Badge variant="outline">{t('listings.statuses.active')}</Badge>
                </div>
                <CardTitle>{t('home.samples.needTitle')}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>{t('home.samples.needDescription')}</CardDescription>
              </CardContent>
              <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{t('home.samples.needLocation')}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{t('listings.accountTypes.organization')}</span>
                </span>
              </CardFooter>
            </Card>
          </div>
        </section>
      </main>
    </div>
  );
}
