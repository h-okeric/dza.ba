import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export function LanguageSwitcher() {
  const { i18n, t } = useTranslation();
  const currentLang: SupportedLanguage = i18n.language.startsWith('bs') ? 'bs' : 'en';

  const handleLanguageChange = (lang: SupportedLanguage) => {
    if (lang !== currentLang) {
      void i18n.changeLanguage(lang);
    }
  };

  return (
    <div
      role="group"
      aria-label={t('nav.languageLabel')}
      className="inline-flex items-center rounded-lg border border-border bg-secondary/60 p-0.5"
    >
      {SUPPORTED_LANGUAGES.map((lang) => {
        const isActive = currentLang === lang;
        return (
          <button
            key={lang}
            type="button"
            onClick={() => handleLanguageChange(lang)}
            aria-pressed={isActive}
            aria-label={t(`language.${lang}Full`)}
            className={cn(
              'min-h-11 min-w-11 sm:min-h-9 sm:min-w-10 rounded-md px-2.5 text-xs font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer',
              isActive
                ? 'bg-background text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {t(`language.${lang}`)}
          </button>
        );
      })}
    </div>
  );
}
