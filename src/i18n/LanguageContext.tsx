import React, { createContext, useContext, useState, useEffect } from 'react';
import { translations, Language, Translations } from './translations.ts';

interface LanguageContextType {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  t: Translations;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const stored = localStorage.getItem('app_language');
      if (stored === 'mn' || stored === 'ru') return stored;
      // Auto-detect Mongolian browser / system language if present
      if (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('mn')) {
        return 'mn';
      }
    } catch {}
    return 'ru';
  });

  const setLang = (newLang: Language) => {
    setLangState(newLang);
    try {
      localStorage.setItem('app_language', newLang);
      document.documentElement.lang = newLang;
    } catch {}
  };

  const toggleLang = () => {
    setLang(lang === 'ru' ? 'mn' : 'ru');
  };

  useEffect(() => {
    try {
      document.documentElement.lang = lang;
    } catch {}
  }, [lang]);

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        t: translations[lang] || translations.ru,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    // Graceful fallback if used outside provider
    return {
      lang: 'ru',
      setLang: () => {},
      toggleLang: () => {},
      t: translations.ru,
    };
  }
  return context;
};
