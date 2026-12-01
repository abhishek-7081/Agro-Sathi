import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { LOCALE_DICTIONARIES, SUPPORTED_LANGUAGES } from '../i18n';
import { fetchTranslation } from '../services/translationService';

const DEFAULT_LANGUAGE = 'en';
const LANGUAGE_STORAGE_KEY = 'language';
const CACHE_STORAGE_KEY = 'translationCache_v2';

const VALID_CODES = new Set(SUPPORTED_LANGUAGES.map((l) => l.code));

function normalizeLanguage(code) {
  return VALID_CODES.has(code) ? code : DEFAULT_LANGUAGE;
}

function interpolate(text, options) {
  if (typeof text !== 'string' || !options || typeof options !== 'object') return text;
  let output = text;
  for (const [optKey, optValue] of Object.entries(options)) {
    if (optKey === 'defaultValue' || optValue === undefined || optValue === null) continue;
    output = output.split(`{{${optKey}}}`).join(String(optValue));
  }
  return output;
}

export const LanguageContext = createContext({
  language: DEFAULT_LANGUAGE,
  setLanguage: () => {},
  languages: SUPPORTED_LANGUAGES,
  t: (key) => key,
  translate: (key) => key,
  getCachedDynamic: (text) => text,
  requestDynamicTranslation: async (text) => text,
  loading: false,
});

export const LanguageProvider = ({ children }) => {
  const [language, setLanguageState] = useState(() => {
    try {
      return normalizeLanguage(localStorage.getItem(LANGUAGE_STORAGE_KEY));
    } catch {
      return DEFAULT_LANGUAGE;
    }
  });

  const [dynamicCache, setDynamicCache] = useState(() => {
    try {
      const saved = localStorage.getItem(CACHE_STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const inFlightRef = useRef(new Map());
  const failedRef = useRef(new Set());

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch {
      // Ignore storage errors
    }
  }, [language]);

  useEffect(() => {
    try {
      localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(dynamicCache));
    } catch {
      // Ignore storage quota errors
    }
  }, [dynamicCache]);

  const setLanguage = useCallback((nextLang) => {
    setLanguageState(normalizeLanguage(nextLang));
  }, []);

  const t = useCallback(
    (key, optionsOrFallback) => {
      if (!key) return '';

      const langDict = LOCALE_DICTIONARIES[language] || LOCALE_DICTIONARIES.en;
      const enDict = LOCALE_DICTIONARIES.en;

      let resolved = langDict[key];
      if (resolved === undefined) {
        resolved = enDict[key];
      }
      if (resolved === undefined) {
        if (typeof optionsOrFallback === 'string') {
          resolved = optionsOrFallback;
        } else if (optionsOrFallback && typeof optionsOrFallback.defaultValue === 'string') {
          resolved = optionsOrFallback.defaultValue;
        } else {
          resolved = key;
        }
      }

      return typeof optionsOrFallback === 'object'
        ? interpolate(resolved, optionsOrFallback)
        : resolved;
    },
    [language]
  );

  const getCachedDynamic = useCallback(
    (text) => {
      if (!text || typeof text !== 'string' || language === 'en') return text;
      const cacheKey = `${language}:${text}`;
      return dynamicCache[cacheKey] || text;
    },
    [language, dynamicCache]
  );

  const requestDynamicTranslation = useCallback(
    async (text) => {
      if (!text || typeof text !== 'string' || language === 'en') return text;
      const cacheKey = `${language}:${text}`;
      if (dynamicCache[cacheKey]) return dynamicCache[cacheKey];
      if (failedRef.current.has(cacheKey)) return text;

      if (inFlightRef.current.has(cacheKey)) {
        return inFlightRef.current.get(cacheKey);
      }

      const promise = fetchTranslation(text, language)
        .then((translated) => {
          if (translated && translated !== text) {
            setDynamicCache((prev) =>
              prev[cacheKey] === translated ? prev : { ...prev, [cacheKey]: translated }
            );
            return translated;
          }
          failedRef.current.add(cacheKey);
          return text;
        })
        .catch(() => {
          failedRef.current.add(cacheKey);
          return text;
        })
        .finally(() => {
          inFlightRef.current.delete(cacheKey);
        });

      inFlightRef.current.set(cacheKey, promise);
      return promise;
    },
    [language, dynamicCache]
  );

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      languages: SUPPORTED_LANGUAGES,
      t,
      translate: t,
      getCachedDynamic,
      requestDynamicTranslation,
      loading: false,
    }),
    [language, setLanguage, t, getCachedDynamic, requestDynamicTranslation]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useDynamicTranslation(text) {
  const { language, getCachedDynamic, requestDynamicTranslation } = useContext(LanguageContext);
  const cached = getCachedDynamic(text);

  useEffect(() => {
    if (language === 'en' || !text || typeof text !== 'string') return;
    if (cached === text) {
      requestDynamicTranslation(text);
    }
  }, [language, text, cached, requestDynamicTranslation]);

  return cached;
}
