import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import bsAuth from '@/locales/bs/auth.json';
import bsCommon from '@/locales/bs/common.json';
import bsListings from '@/locales/bs/listings.json';
import bsMessages from '@/locales/bs/messages.json';
import bsProfile from '@/locales/bs/profile.json';
import enAuth from '@/locales/en/auth.json';
import enCommon from '@/locales/en/common.json';
import enListings from '@/locales/en/listings.json';
import enMessages from '@/locales/en/messages.json';
import enProfile from '@/locales/en/profile.json';

export const LANGUAGE_STORAGE_KEY = 'dza-lang';
export const SUPPORTED_LANGUAGES = ['en', 'bs'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

function getInitialLanguage(): SupportedLanguage {
  if (typeof window === 'undefined') {
    return 'en';
  }
  try {
    const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (stored === 'en' || stored === 'bs') {
      return stored;
    }
  } catch {
    // Ignore storage access errors in restricted browsing contexts
  }
  return 'en';
}

function syncDocumentLanguage(language: string): void {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = language;
  }
}

const initialLanguage = getInitialLanguage();

void i18n.use(initReactI18next).init({
  resources: {
    en: {
      common: enCommon,
      auth: enAuth,
      listings: enListings,
      messages: enMessages,
      profile: enProfile,
    },
    bs: {
      common: bsCommon,
      auth: bsAuth,
      listings: bsListings,
      messages: bsMessages,
      profile: bsProfile,
    },
  },
  lng: initialLanguage,
  fallbackLng: 'en',
  defaultNS: 'common',
  ns: ['common', 'auth', 'listings', 'messages', 'profile'],
  interpolation: {
    escapeValue: false,
  },
});

syncDocumentLanguage(initialLanguage);

i18n.on('languageChanged', (nextLanguage) => {
  syncDocumentLanguage(nextLanguage);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, nextLanguage);
    } catch {
      // Ignore storage access errors
    }
  }
});

export default i18n;
