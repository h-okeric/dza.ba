import * as React from 'react';
import { HeartHandshake, LogOut } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { SafetyTipsTrigger } from '@/components/safety/SafetyTipsDialog';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';

export function AppFooter() {
  const { t } = useTranslation();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = React.useState(false);

  const currentYear = new Date().getFullYear();

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      navigate('/', { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <footer className="border-t border-border bg-muted/30">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="space-y-3 md:col-span-6">
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-md text-lg font-bold tracking-tight text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <HeartHandshake className="size-4" aria-hidden="true" />
              </span>
              <span>{t('app.name')}</span>
            </Link>

            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
              {t('footer.mission')}
            </p>

            <Badge variant="offer" className="px-3 py-1 text-xs whitespace-normal text-left">
              <HeartHandshake className="shrink-0" aria-hidden="true" />
              <span>{t('footer.freeEthos')}</span>
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-6 sm:gap-8 md:col-span-6 md:justify-items-end">
            <nav aria-labelledby="footer-explore-heading" className="space-y-3">
              <p id="footer-explore-heading" className="text-sm font-semibold text-foreground">
                {t('footer.exploreHeading')}
              </p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>
                  <Link
                    to="/"
                    className="inline-flex min-h-11 items-center rounded-sm transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8"
                  >
                    {t('nav.home')}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/browse"
                    className="inline-flex min-h-11 items-center rounded-sm transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8"
                  >
                    {t('nav.browse')}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/post"
                    className="inline-flex min-h-11 items-center rounded-sm transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8"
                  >
                    {t('nav.postListing')}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/messages"
                    className="inline-flex min-h-11 items-center rounded-sm transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8"
                  >
                    {t('nav.messages')}
                  </Link>
                </li>
                <li>
                  <SafetyTipsTrigger
                    variant="link"
                    className="min-h-11 sm:min-h-8"
                  />
                </li>
              </ul>
            </nav>

            <nav aria-labelledby="footer-account-heading" className="space-y-3">
              <p id="footer-account-heading" className="text-sm font-semibold text-foreground">
                {t('footer.accountHeading')}
              </p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {user ? (
                  <>
                    <li>
                      <Link
                        to="/dashboard"
                        className="inline-flex min-h-11 items-center rounded-sm transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8"
                      >
                        {t('nav.dashboard')}
                      </Link>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={handleSignOut}
                        disabled={signingOut}
                        className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-sm transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 sm:min-h-8"
                      >
                        <LogOut className="size-3.5" aria-hidden="true" />
                        <span>{t('nav.signOut')}</span>
                      </button>
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      <Link
                        to="/login"
                        className="inline-flex min-h-11 items-center rounded-sm transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8"
                      >
                        {t('nav.login')}
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/signup"
                        className="inline-flex min-h-11 items-center rounded-sm transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8"
                      >
                        {t('nav.signup')}
                      </Link>
                    </li>
                  </>
                )}
              </ul>
            </nav>
          </div>
        </div>

        <div className="border-t border-border pt-6 text-xs text-muted-foreground">
          <p>{t('footer.copyright', { year: currentYear })}</p>
        </div>
      </div>
    </footer>
  );
}
