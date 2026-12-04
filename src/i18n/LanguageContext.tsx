import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { LANGUAGE_STORAGE_KEY, type Language, type TranslationParams } from './types';
import { ko, type TranslationKey } from './translations/ko';
import { en } from './translations/en';
import { zh } from './translations/zh';
import { ja } from './translations/ja';
import { progressionKo, type ProgressionKey } from './content/progression.ko';
import { progressionEn } from './content/progression.en';
import { progressionZh } from './content/progression.zh';
import { progressionJa } from './content/progression.ja';

const DICTIONARIES: Record<Language, Record<TranslationKey, string>> = {
  ko,
  en,
  zh,
  ja,
};

const CONTENT_DICTIONARIES: Record<Language, Record<ProgressionKey, string>> = {
  ko: progressionKo,
  en: progressionEn,
  zh: progressionZh,
  ja: progressionJa,
};

function isSupportedLanguage(v: unknown): v is Language {
  return v === 'ko' || v === 'en' || v === 'zh' || v === 'ja';
}

export function detectInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'ko';
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (isSupportedLanguage(saved)) return saved;
  } catch {
    // ignore storage access errors
  }
  const navLang = (navigator.language || '').toLowerCase();
  if (navLang.startsWith('en')) return 'en';
  if (navLang.startsWith('zh')) return 'zh';
  if (navLang.startsWith('ja')) return 'ja';
  return 'ko';
}

export function translate(
  lang: Language,
  key: TranslationKey,
  params?: TranslationParams
): string {
  const dict = DICTIONARIES[lang] ?? ko;
  const template = dict[key] ?? ko[key] ?? key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, token: string) =>
    params[token] !== undefined ? String(params[token]) : `{${token}}`
  );
}

export function translateContent(
  lang: Language,
  key: ProgressionKey | (string & {}),
  params?: TranslationParams
): string {
  const dict = CONTENT_DICTIONARIES[lang] as Record<string, string> | undefined;
  const fallback = progressionKo as Record<string, string>;
  const template = dict?.[key] ?? fallback[key] ?? key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, token: string) =>
    params[token] !== undefined ? String(params[token]) : `{${token}}`
  );
}

interface LanguageContextValue {
  lang: Language;
  setLang: (next: Language) => void;
  t: (key: TranslationKey, params?: TranslationParams) => string;
  tContent: (key: ProgressionKey | (string & {}), params?: TranslationParams) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'ko',
  setLang: () => {},
  t: (key, params) => translate('ko', key, params),
  tContent: (key, params) => translateContent('ko', key, params),
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(detectInitialLanguage);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = lang;
    document.documentElement.dataset.lang = lang;
  }, [lang]);

  const t = useCallback(
    (key: TranslationKey, params?: TranslationParams) => translate(lang, key, params),
    [lang]
  );

  const tContent = useCallback(
    (key: ProgressionKey | (string & {}), params?: TranslationParams) =>
      translateContent(lang, key, params),
    [lang]
  );

  const value = useMemo(() => ({ lang, setLang, t, tContent }), [lang, setLang, t, tContent]);

  return (
    <LanguageContext.Provider value={value}>
      <div data-lang={lang} className="contents">
        {children}
      </div>
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}

export type { Language, TranslationKey, ProgressionKey, TranslationParams };
