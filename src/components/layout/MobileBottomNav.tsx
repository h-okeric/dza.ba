import { Building2, Home, LogIn, MessageSquare, Plus, Search, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useUnreadMessages } from '@/hooks/useUnreadMessages';
import { cn } from '@/lib/utils';

export function MobileBottomNav() {
  const { t } = useTranslation();
  const { user, profile } = useAuth();
  const { unreadCount } = useUnreadMessages();

  const isOrganization =
    profile?.account_type === 'organization' ||
    user?.user_metadata?.account_type === 'organization';

  const accountTo = user ? '/dashboard' : '/login';
  const accountLabel = user ? t('nav.dashboard') : t('nav.login');

  const itemClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-[4px] px-1 py-1 text-[11px] font-semibold leading-tight transition-colors duration-150 ease-out outline-none focus-visible:ring-2 focus-visible:ring-ring',
      isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
    );

  return (
    <nav
      aria-label={t('nav.mobileNavLabel')}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-5 items-center gap-0.5 px-1.5 py-1.5">
        <NavLink to="/" end className={itemClass}>
          <Home className="size-5 shrink-0" aria-hidden="true" />
          <span className="max-w-full truncate">{t('nav.home')}</span>
        </NavLink>

        <NavLink to="/browse" className={itemClass}>
          <Search className="size-5 shrink-0" aria-hidden="true" />
          <span className="max-w-full truncate">{t('nav.browse')}</span>
        </NavLink>

        <NavLink
          to="/post"
          className={({ isActive }) =>
            cn(
              'flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-[4px] border px-1 py-1 text-[11px] font-semibold leading-tight transition-colors duration-150 ease-out outline-none focus-visible:ring-2 focus-visible:ring-ring',
              isActive
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-primary bg-primary text-primary-foreground hover:bg-primary-hover',
            )
          }
        >
          <Plus className="size-5 shrink-0" aria-hidden="true" />
          <span className="max-w-full truncate">{t('nav.post')}</span>
        </NavLink>

        <NavLink
          to="/messages"
          className={itemClass}
          aria-label={
            user && unreadCount > 0
              ? t('nav.messagesWithUnread', { count: unreadCount })
              : undefined
          }
        >
          <span className="relative inline-flex">
            <MessageSquare className="size-5 shrink-0" aria-hidden="true" />
            {user && unreadCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute -right-1.5 -top-1 inline-block size-2.5 rounded-full bg-primary ring-2 ring-card"
              />
            )}
          </span>
          <span className="max-w-full truncate">{t('nav.messages')}</span>
        </NavLink>

        <NavLink to={accountTo} className={itemClass}>
          {user ? (
            isOrganization ? (
              <Building2 className="size-5 shrink-0" aria-hidden="true" />
            ) : (
              <User className="size-5 shrink-0" aria-hidden="true" />
            )
          ) : (
            <LogIn className="size-5 shrink-0" aria-hidden="true" />
          )}
          <span className="max-w-full truncate">{accountLabel}</span>
        </NavLink>
      </div>
    </nav>
  );
}
