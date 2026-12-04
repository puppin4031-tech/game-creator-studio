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
import { worldKo, type WorldContentKey } from './content/world.ko';
import { worldEn } from './content/world.en';
import { worldZh } from './content/world.zh';
import { worldJa } from './content/world.ja';
import { tutorialKo, type TutorialKey } from './content/tutorial.ko';
import { tutorialEn } from './content/tutorial.en';
import { tutorialZh } from './content/tutorial.zh';
import { tutorialJa } from './content/tutorial.ja';
import { shamanKo, type ShamanKey } from './content/shaman.ko';
import { shamanEn } from './content/shaman.en';
import { shamanZh } from './content/shaman.zh';
import { shamanJa } from './content/shaman.ja';
import { facilitiesKo, type FacilitiesKey } from './content/facilities.ko';
import { facilitiesEn } from './content/facilities.en';
import { facilitiesZh } from './content/facilities.zh';
import { facilitiesJa } from './content/facilities.ja';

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

const WORLD_DICTIONARIES: Record<Language, Record<WorldContentKey, string>> = {
  ko: worldKo,
  en: worldEn,
  zh: worldZh,
  ja: worldJa,
};

const TUTORIAL_DICTIONARIES: Record<Language, Record<TutorialKey, string>> = {
  ko: tutorialKo,
  en: tutorialEn,
  zh: tutorialZh,
  ja: tutorialJa,
};

const SHAMAN_DICTIONARIES: Record<Language, Record<ShamanKey, string>> = {
  ko: shamanKo,
  en: shamanEn,
  zh: shamanZh,
  ja: shamanJa,
};

const FACILITIES_DICTIONARIES: Record<Language, Record<FacilitiesKey, string>> = {
  ko: facilitiesKo,
  en: facilitiesEn,
  zh: facilitiesZh,
  ja: facilitiesJa,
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

export function translateWorld(
  lang: Language,
  key: WorldContentKey | (string & {}),
  params?: TranslationParams
): string {
  const dict = WORLD_DICTIONARIES[lang] as Record<string, string> | undefined;
  const fallback = worldKo as Record<string, string>;
  const template = dict?.[key] ?? fallback[key] ?? key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, token: string) =>
    params[token] !== undefined ? String(params[token]) : `{${token}}`
  );
}

export function translateTutorial(
  lang: Language,
  key: TutorialKey | (string & {}),
  params?: TranslationParams
): string {
  const dict = TUTORIAL_DICTIONARIES[lang] as Record<string, string> | undefined;
  const fallback = tutorialKo as Record<string, string>;
  const template = dict?.[key] ?? fallback[key] ?? key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, token: string) =>
    params[token] !== undefined ? String(params[token]) : `{${token}}`
  );
}

export function translateShaman(
  lang: Language,
  key: ShamanKey | (string & {}),
  params?: TranslationParams
): string {
  const dict = SHAMAN_DICTIONARIES[lang] as Record<string, string> | undefined;
  const fallback = shamanKo as Record<string, string>;
  const template = dict?.[key] ?? fallback[key] ?? key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, token: string) =>
    params[token] !== undefined ? String(params[token]) : `{${token}}`
  );
}

export function translateFac(
  lang: Language,
  key: FacilitiesKey | (string & {}),
  params?: TranslationParams
): string {
  const dict = FACILITIES_DICTIONARIES[lang] as Record<string, string> | undefined;
  const fallback = facilitiesKo as Record<string, string>;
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
  tWorld: (key: WorldContentKey | (string & {}), params?: TranslationParams) => string;
  tItem: (itemId: string, fallbackName?: string) => string;
  tMob: (mobId: string, fallbackName?: string) => string;
  tNode: (nodeId: string, fallbackName?: string) => string;
  tPet: (petId: string, fallbackName?: string) => string;
  tTut: (key: TutorialKey | (string & {}), params?: TranslationParams) => string;
  tShaman: (key: ShamanKey | (string & {}), params?: TranslationParams) => string;
  tFac: (key: FacilitiesKey | (string & {}), params?: TranslationParams) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'ko',
  setLang: () => {},
  t: (key, params) => translate('ko', key, params),
  tContent: (key, params) => translateContent('ko', key, params),
  tWorld: (key, params) => translateWorld('ko', key, params),
  tItem: (id, fb) => fb ?? id,
  tMob: (id, fb) => fb ?? id,
  tNode: (id, fb) => fb ?? id,
  tPet: (id, fb) => fb ?? id,
  tTut: (key, params) => translateTutorial('ko', key, params),
  tShaman: (key, params) => translateShaman('ko', key, params),
  tFac: (key, params) => translateFac('ko', key, params),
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

  const tWorld = useCallback(
    (key: WorldContentKey | (string & {}), params?: TranslationParams) =>
      translateWorld(lang, key, params),
    [lang]
  );

  const tItem = useCallback(
    (itemId: string, fallbackName?: string) => {
      const k = `item.${itemId}`;
      const res = translateWorld(lang, k);
      return res === k ? (fallbackName ?? itemId) : res;
    },
    [lang]
  );

  const tMob = useCallback(
    (mobId: string, fallbackName?: string) => {
      const k = `mob.${mobId}`;
      const res = translateWorld(lang, k);
      return res === k ? (fallbackName ?? mobId) : res;
    },
    [lang]
  );

  const tNode = useCallback(
    (nodeId: string, fallbackName?: string) => {
      const k = `node.${nodeId}`;
      const res = translateWorld(lang, k);
      return res === k ? (fallbackName ?? nodeId) : res;
    },
    [lang]
  );

  const tPet = useCallback(
    (petId: string, fallbackName?: string) => {
      const k = `pet.${petId}`;
      const res = translateWorld(lang, k);
      return res === k ? (fallbackName ?? petId) : res;
    },
    [lang]
  );

  const tTut = useCallback(
    (key: TutorialKey | (string & {}), params?: TranslationParams) =>
      translateTutorial(lang, key, params),
    [lang]
  );

  const tShaman = useCallback(
    (key: ShamanKey | (string & {}), params?: TranslationParams) =>
      translateShaman(lang, key, params),
    [lang]
  );

  const tFac = useCallback(
    (key: FacilitiesKey | (string & {}), params?: TranslationParams) =>
      translateFac(lang, key, params),
    [lang]
  );

  const value = useMemo(
    () => ({ lang, setLang, t, tContent, tWorld, tItem, tMob, tNode, tPet, tTut, tShaman, tFac }),
    [lang, setLang, t, tContent, tWorld, tItem, tMob, tNode, tPet, tTut, tShaman, tFac]
  );

  return (
    <LanguageContext.Provider value={value}>
      <div data-lang={lang} className="contents">
        {children}
      </div>
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  const lang: Language = ctx && isSupportedLanguage(ctx.lang) ? ctx.lang : 'ko';

  const safeT =
    typeof ctx?.t === 'function'
      ? ctx.t
      : (key: TranslationKey, params?: TranslationParams) => translate(lang, key, params);

  const safeTContent =
    typeof ctx?.tContent === 'function'
      ? ctx.tContent
      : (key: ProgressionKey | (string & {}), params?: TranslationParams) =>
          translateContent(lang, key, params);

  const safeTWorld =
    typeof ctx?.tWorld === 'function'
      ? ctx.tWorld
      : (key: WorldContentKey | (string & {}), params?: TranslationParams) =>
          translateWorld(lang, key, params);

  const safeTItem =
    typeof ctx?.tItem === 'function'
      ? ctx.tItem
      : (itemId: string, fallbackName?: string) => {
          const k = `item.${itemId}`;
          const res = translateWorld(lang, k);
          return res === k ? (fallbackName ?? itemId) : res;
        };

  const safeTMob =
    typeof ctx?.tMob === 'function'
      ? ctx.tMob
      : (mobId: string, fallbackName?: string) => {
          const k = `mob.${mobId}`;
          const res = translateWorld(lang, k);
          return res === k ? (fallbackName ?? mobId) : res;
        };

  const safeTNode =
    typeof ctx?.tNode === 'function'
      ? ctx.tNode
      : (nodeId: string, fallbackName?: string) => {
          const k = `node.${nodeId}`;
          const res = translateWorld(lang, k);
          return res === k ? (fallbackName ?? nodeId) : res;
        };

  const safeTPet =
    typeof ctx?.tPet === 'function'
      ? ctx.tPet
      : (petId: string, fallbackName?: string) => {
          const k = `pet.${petId}`;
          const res = translateWorld(lang, k);
          return res === k ? (fallbackName ?? petId) : res;
        };

  const safeTTut =
    typeof ctx?.tTut === 'function'
      ? ctx.tTut
      : (key: TutorialKey | (string & {}), params?: TranslationParams) =>
          translateTutorial(lang, key, params);

  const safeTShaman =
    typeof ctx?.tShaman === 'function'
      ? ctx.tShaman
      : (key: ShamanKey | (string & {}), params?: TranslationParams) =>
          translateShaman(lang, key, params);

  const safeTFac =
    typeof ctx?.tFac === 'function'
      ? ctx.tFac
      : (key: FacilitiesKey | (string & {}), params?: TranslationParams) =>
          translateFac(lang, key, params);

  return {
    lang,
    setLang: typeof ctx?.setLang === 'function' ? ctx.setLang : () => {},
    t: safeT,
    tContent: safeTContent,
    tWorld: safeTWorld,
    tItem: safeTItem,
    tMob: safeTMob,
    tNode: safeTNode,
    tPet: safeTPet,
    tTut: safeTTut,
    tShaman: safeTShaman,
    tFac: safeTFac,
  };
}

export type { Language, TranslationKey, ProgressionKey, WorldContentKey, TutorialKey, ShamanKey, FacilitiesKey, TranslationParams };
