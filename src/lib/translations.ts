import en from '../../messages/en.json';
import ar from '../../messages/ar.json';
import tr from '../../messages/tr.json';

export const translations = {
  en,
  ar,
  tr
} as const;

export type TranslationKeys = keyof typeof en;
export type SupportedLanguage = 'en' | 'ar' | 'tr';
