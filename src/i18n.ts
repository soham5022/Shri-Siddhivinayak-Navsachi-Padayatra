import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import mrTranslations from './locales/mr.json';
import enTranslations from './locales/en.json';
import type { SupportedLanguage } from './types/padayatra';

export const LANGUAGE_STORAGE_KEY = 'padayatra_language';

function getInitialLanguage(): SupportedLanguage {
  if (typeof window === 'undefined') {
    return 'mr';
  }
  try {
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved === 'en' || saved === 'mr') {
      return saved;
    }
  } catch {
    // Ignore storage access errors in private browsing environments.
  }
  return 'mr';
}

const initialLanguage = getInitialLanguage();

void i18n.use(initReactI18next).init({
  resources: {
    mr: { translation: mrTranslations },
    en: { translation: enTranslations },
  },
  lng: initialLanguage,
  fallbackLng: 'mr',
  supportedLngs: ['mr', 'en'],
  interpolation: {
    escapeValue: false,
  },
});

export function syncDocumentLanguage(lang: SupportedLanguage): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang;
  const metaTitle = i18n.t('meta.title', { lng: lang });
  const metaDesc = i18n.t('meta.description', { lng: lang });
  document.title = metaTitle;
  const descTag = document.querySelector('meta[name="description"]');
  if (descTag) {
    descTag.setAttribute('content', metaDesc);
  }
}

syncDocumentLanguage(initialLanguage);

i18n.on('languageChanged', (lng) => {
  const normalized: SupportedLanguage = lng === 'en' ? 'en' : 'mr';
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, normalized);
  } catch {
    // Ignore storage write errors.
  }
  syncDocumentLanguage(normalized);
});

export default i18n;
