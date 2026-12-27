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
      className="inline-flex items-center overflow-hidden rounded-[4px] border border-border bg-card"
    >
      {SUPPORTED_LANGUAGES.map((lang, index) => {
        const isActive = currentLang === lang;
        return (
          <button
            key={lang}
            type="button"
            onClick={() => handleLanguageChange(lang)}
            aria-pressed={isActive}
            aria-label={t(`language.${lang}Full`)}
            className={cn(
              'min-h-11 min-w-11 px-2.5 text-xs font-semibold tracking-[0.03em] transition-colors duration-150 ease-out outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset cursor-pointer sm:min-h-9 sm:min-w-9',
              index > 0 && 'border-l border-border',
              isActive
                ? 'bg-foreground text-background'
                : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
            )}
          >
            {t(`language.${lang}`)}
          </button>
        );
      })}
    </div>
  );
}
