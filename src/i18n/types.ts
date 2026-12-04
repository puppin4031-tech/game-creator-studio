export type Language = 'ko' | 'en' | 'zh' | 'ja';

export type TranslationParams = Record<string, string | number>;

export interface LanguageOption {
  code: Language;
  shortLabel: 'KR' | 'EN' | 'CN' | 'JP';
  nativeLabel: string;
}

export const LANGUAGE_OPTIONS: readonly LanguageOption[] = [
  { code: 'ko', shortLabel: 'KR', nativeLabel: '한국어 (KR)' },
  { code: 'en', shortLabel: 'EN', nativeLabel: 'English (EN)' },
  { code: 'zh', shortLabel: 'CN', nativeLabel: '中文 (CN)' },
  { code: 'ja', shortLabel: 'JP', nativeLabel: '日本語 (JP)' },
] as const;

export const LANGUAGE_STORAGE_KEY = 'colonion_lang';
