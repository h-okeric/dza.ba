import * as React from 'react';
import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Navigate, Outlet, useLocation, type Location } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';

interface GuestOnlyRouteProps {
  children?: React.ReactNode;
}

interface RedirectLocationState {
  from?: Location;
}

function getSafeRedirectTarget(state: unknown): string {
  const from = (state as RedirectLocationState | null)?.from;
  if (!from?.pathname) {
    return '/';
  }
  if (from.pathname === '/login' || from.pathname === '/signup') {
    return '/';
  }
  return `${from.pathname}${from.search ?? ''}${from.hash ?? ''}`;
}

export function GuestOnlyRoute({ children }: GuestOnlyRouteProps) {
  const { user, loading } = useAuth();
  const location = useLocation();
  const { t } = useTranslation('auth');

  if (loading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-4 text-foreground"
      >
        <Loader2 className="size-7 animate-spin text-primary" aria-hidden="true" />
        <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
      </div>
    );
  }

  if (user) {
    return <Navigate to={getSafeRedirectTarget(location.state)} replace />;
  }

  return children ? <>{children}</> : <Outlet />;
}
