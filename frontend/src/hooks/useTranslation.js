import { useCallback, useContext } from 'react';
import { LanguageContext } from '../context/LanguageContext';

export const useTranslation = () => {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error('useTranslation must be used within a LanguageProvider');
  }

  const { t: contextT, language, setLanguage, languages } = context;

  const t = useCallback(
    (key, optionsOrFallback) => contextT(key, optionsOrFallback),
    [contextT]
  );

  return {
    t,
    language,
    setLanguage,
    languages,
    i18n: {
      language,
      changeLanguage: setLanguage,
    },
  };
};

export default useTranslation;
