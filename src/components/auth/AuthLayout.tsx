import * as React from 'react';
import { Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { isSupabaseConfigured } from '@/lib/supabase';
import { cn } from '@/lib/utils';

interface AuthLayoutProps {
  children: React.ReactNode;
  maxWidth?: 'md' | 'xl' | '2xl';
}

export function AuthLayout({ children, maxWidth = '2xl' }: AuthLayoutProps) {
  const { t } = useTranslation('auth');

  return (
    <div
      className={cn(
        'mx-auto flex w-full flex-col gap-5 px-4 py-8 sm:px-6 sm:py-12',
        maxWidth === 'md'
          ? 'max-w-md'
          : maxWidth === 'xl'
            ? 'max-w-xl'
            : 'max-w-2xl',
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
    </div>
  );
}
