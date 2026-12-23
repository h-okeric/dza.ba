import { ArrowLeft, CheckCircle2, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router-dom';
import { ScaffoldHeader } from '@/components/scaffold-header';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

interface BrowseLocationState {
  onboardingSaved?: boolean;
}

export function BrowsePage() {
  const { t } = useTranslation(['common', 'auth']);
  const location = useLocation();
  const state = (location.state as BrowseLocationState | null) ?? null;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <ScaffoldHeader />

      <main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-10 sm:px-6 sm:py-14">
        {state?.onboardingSaved && (
          <Alert variant="success">
            <CheckCircle2 aria-hidden="true" />
            <AlertDescription>{t('auth:onboarding.saveSuccess')}</AlertDescription>
          </Alert>
        )}

        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            {t('common:browse.title')}
          </h1>
          <p className="text-base text-muted-foreground">{t('common:browse.description')}</p>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2 text-primary">
              <Search className="size-5" aria-hidden="true" />
              <CardTitle>{t('common:nav.browse')}</CardTitle>
            </div>
            <CardDescription>{t('common:browse.comingSoon')}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link to="/">
                <ArrowLeft aria-hidden="true" />
                <span>{t('common:browse.backHome')}</span>
              </Link>
            </Button>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
