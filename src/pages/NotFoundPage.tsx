import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ScaffoldHeader } from '@/components/scaffold-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <ScaffoldHeader />

      <main className="mx-auto flex max-w-xl flex-col items-center gap-5 px-4 py-20 text-center sm:px-6">
        <Badge variant="secondary" className="px-3 py-1 text-sm">
          {t('notFound.code')}
        </Badge>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {t('notFound.title')}
        </h1>
        <p className="text-base text-muted-foreground">{t('notFound.description')}</p>
        <Button asChild size="lg">
          <Link to="/">
            <ArrowLeft aria-hidden="true" />
            <span>{t('notFound.backHome')}</span>
          </Link>
        </Button>
      </main>
    </div>
  );
}
