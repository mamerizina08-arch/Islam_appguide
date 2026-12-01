import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import fr from './locales/fr.json';
import en from './locales/en.json';
import ar from './locales/ar.json';
import { readPreference, writePreference } from '../lib/preferences';

export const SUPPORTED_LANGUAGES = ['fr', 'en', 'ar'] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];

export const isLanguage = (value: unknown): value is Language =>
  typeof value === 'string' && (SUPPORTED_LANGUAGES as readonly string[]).includes(value);

export const directionOf = (language: Language): 'ltr' | 'rtl' => (language === 'ar' ? 'rtl' : 'ltr');

const LANGUAGE_KEY = 'language';

/** Mirrors the active language on <html> so CSS and assistive tech follow (lang + dir). */
export function applyDocumentLanguage(language: Language) {
  document.documentElement.lang = language;
  document.documentElement.dir = directionOf(language);
}

export function setLanguage(language: Language) {
  writePreference(LANGUAGE_KEY, language);
  void i18n.changeLanguage(language);
}

const stored = readPreference(LANGUAGE_KEY);
const initialLanguage: Language = isLanguage(stored) ? stored : 'fr';

void i18n.use(initReactI18next).init({
  resources: { fr: { translation: fr }, en: { translation: en }, ar: { translation: ar } },
  lng: initialLanguage,
  fallbackLng: 'fr',
  interpolation: { escapeValue: false },
  returnNull: false
});

applyDocumentLanguage(initialLanguage);
i18n.on('languageChanged', (language) => {
  if (isLanguage(language)) applyDocumentLanguage(language);
});

export default i18n;
