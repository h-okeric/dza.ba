import * as React from 'react';
import { Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ScaffoldHeader } from '@/components/scaffold-header';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { isSupabaseConfigured } from '@/lib/supabase';
import { cn } from '@/lib/utils';

interface AuthLayoutProps {
  children: React.ReactNode;
  maxWidth?: 'md' | '2xl';
}

export function AuthLayout({ children, maxWidth = 'md' }: AuthLayoutProps) {
  const { t } = useTranslation('auth');

  return (
    <div className="min-h-screen bg-background text-foreground">
      <ScaffoldHeader />

      <main
        className={cn(
          'mx-auto flex w-full flex-col gap-5 px-4 py-8 sm:px-6 sm:py-12',
          maxWidth === 'md' ? 'max-w-md' : 'max-w-2xl',
        )}
      >
        {!isSupabaseConfigured && (
          <Alert variant="warning">
            <Info aria-hidden="true" />
            <div>
              <AlertTitle>{t('configNotice.title')}</AlertTitle>
              <AlertDescription>{t('configNotice.description')}</AlertDescription>
            </div>
          </Alert>
        )}

        {children}
      </main>
    </div>
  );
}
