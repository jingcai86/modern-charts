import { configureI18n, type ChartMessages } from '../../../src/core/i18n';
import translations from './language-messages.json';

export const STUDIO_LANGUAGE_STORAGE_KEY = 'modern-charts-language';

const languageDirections = {
  'en-US': 'ltr',
  'de-DE': 'ltr',
  'es-ES': 'ltr',
  'fr-FR': 'ltr',
  'it-IT': 'ltr',
  'pt-BR': 'ltr',
  'ja-JP': 'ltr',
  'ko-KR': 'ltr',
  'zh-CN': 'ltr',
  'ar-EG': 'rtl'
} as const;

export type StudioLanguage = keyof typeof languageDirections;

const defaultLanguage = 'en-US';
const studioLanguageMessages = translations satisfies Record<
  Exclude<StudioLanguage, typeof defaultLanguage>,
  ChartMessages
>;
let currentLanguage: StudioLanguage = defaultLanguage;

function isStudioLanguage(value: string | null): value is StudioLanguage {
  return value !== null && Object.hasOwn(languageDirections, value);
}

function readStoredLanguage(): StudioLanguage {
  try {
    const value = localStorage.getItem(STUDIO_LANGUAGE_STORAGE_KEY);
    if (isStudioLanguage(value)) return value;
  } catch {
    // Storage can be unavailable in a restricted browser context.
  }
  return defaultLanguage;
}

function applyStudioLanguage(language: StudioLanguage): StudioLanguage {
  currentLanguage = language;
  configureI18n({
    locale: language,
    direction: languageDirections[language],
    messages: language === defaultLanguage ? undefined : studioLanguageMessages[language]
  });
  return language;
}

export function initializeStudioLanguage(): StudioLanguage {
  return applyStudioLanguage(readStoredLanguage());
}

export function getStudioLanguage(): StudioLanguage {
  return currentLanguage;
}

export function setStudioLanguage(value: string): StudioLanguage {
  if (!isStudioLanguage(value) || value === currentLanguage) return currentLanguage;

  applyStudioLanguage(value);
  try {
    localStorage.setItem(STUDIO_LANGUAGE_STORAGE_KEY, value);
  } catch {
    // The active tab still uses the selected language.
  }
  return currentLanguage;
}

export function subscribeStudioLanguageChanges(onChange: (language: StudioLanguage) => void): void {
  window.addEventListener('storage', (event) => {
    if (event.key !== STUDIO_LANGUAGE_STORAGE_KEY && event.key !== null) return;
    if (event.storageArea && event.storageArea !== localStorage) return;

    const language = readStoredLanguage();
    if (language !== currentLanguage) onChange(applyStudioLanguage(language));
  });
}
