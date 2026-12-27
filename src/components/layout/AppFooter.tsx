import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { BrandMark } from '@/components/icons/BrandMark';
import { MissionTrigger } from '@/components/safety/MissionDialog';
import { SafetyTipsTrigger } from '@/components/safety/SafetyTipsDialog';
import type { SupportedLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export function AppFooter() {
  const { t, i18n } = useTranslation('common');
  const currentLang: SupportedLanguage = i18n.language.startsWith('bs') ? 'bs' : 'en';

  const handleLanguageChange = (lang: SupportedLanguage) => {
    if (lang !== currentLang) {
      void i18n.changeLanguage(lang);
    }
  };

  return (
    <footer className="mt-auto border-t border-border bg-background">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <Link
            to="/"
            aria-label={t('app.name')}
            className="inline-flex min-h-11 items-center gap-2 rounded-[4px] font-heading font-semibold text-foreground transition-colors duration-150 ease-out hover:text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9"
          >
            <BrandMark className="size-5 rounded-[4px]" iconClassName="size-3.5" />
            <span>{t('app.name')}</span>
          </Link>
          <span aria-hidden="true">·</span>
          <span>{t('footer.countryLabel')}</span>
          <span aria-hidden="true">·</span>
          <SafetyTipsTrigger
            variant="link"
            className="min-h-11 underline decoration-border underline-offset-4 hover:text-primary sm:min-h-9"
          />
          <span aria-hidden="true">·</span>
          <MissionTrigger
            label={t('footer.fullMission')}
            className="inline-flex min-h-11 items-center text-sm text-muted-foreground decoration-border hover:text-primary sm:min-h-9"
          />
        </div>

        <div className="flex items-center gap-2 text-xs sm:text-sm">
          <span>{t('footer.languageLabel')}</span>
          <button
            type="button"
            onClick={() => handleLanguageChange('en')}
            aria-pressed={currentLang === 'en'}
            className={cn(
              'min-h-11 cursor-pointer rounded-[2px] px-1 underline-offset-4 transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9',
              currentLang === 'en'
                ? 'font-semibold text-foreground underline decoration-primary'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {t('language.enFull')}
          </button>
          <span aria-hidden="true">/</span>
          <button
            type="button"
            onClick={() => handleLanguageChange('bs')}
            aria-pressed={currentLang === 'bs'}
            className={cn(
              'min-h-11 cursor-pointer rounded-[2px] px-1 underline-offset-4 transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9',
              currentLang === 'bs'
                ? 'font-semibold text-foreground underline decoration-primary'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {t('language.bsFull')}
          </button>
        </div>
      </div>
    </footer>
  );
}
