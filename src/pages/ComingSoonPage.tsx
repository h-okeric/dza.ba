import { ArrowLeft, FileText, MessageSquare, PlusCircle, Search, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';

interface ComingSoonPageProps {
  feature: 'post' | 'messages' | 'listingDetail';
}

export function ComingSoonPage({ feature }: ComingSoonPageProps) {
  const { t } = useTranslation();
  const Icon =
    feature === 'post'
      ? PlusCircle
      : feature === 'listingDetail'
        ? FileText
        : MessageSquare;

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-12 sm:px-6 sm:py-16">
      <Card className="text-center">
        <CardHeader className="items-center gap-4">
          <Badge variant="offer" className="px-3 py-1">
            <Sparkles aria-hidden="true" />
            <span>{t('comingSoon.badge')}</span>
          </Badge>

          <span className="flex size-14 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
            <Icon className="size-7" aria-hidden="true" />
          </span>

          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {t(`comingSoon.${feature}.title`)}
            </h1>
            <CardDescription className="mx-auto max-w-md text-base">
              {t(`comingSoon.${feature}.description`)}
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild size="lg" className="w-full sm:w-auto">
            <Link to="/browse">
              <Search aria-hidden="true" />
              <span>{t('comingSoon.backBrowse')}</span>
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
            <Link to="/">
              <ArrowLeft aria-hidden="true" />
              <span>{t('comingSoon.backHome')}</span>
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
