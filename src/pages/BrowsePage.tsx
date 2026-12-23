import { ArrowLeft, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ScaffoldHeader } from '@/components/scaffold-header';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export function BrowsePage() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <ScaffoldHeader />

      <main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-10 sm:px-6 sm:py-14">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            {t('browse.title')}
          </h1>
          <p className="text-base text-muted-foreground">{t('browse.description')}</p>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2 text-primary">
              <Search className="size-5" aria-hidden="true" />
              <CardTitle>{t('nav.browse')}</CardTitle>
            </div>
            <CardDescription>{t('browse.comingSoon')}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link to="/">
                <ArrowLeft aria-hidden="true" />
                <span>{t('browse.backHome')}</span>
              </Link>
            </Button>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
