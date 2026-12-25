import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { translations, Language, Translations } from './translations.ts';

type TrFn = {
  (ru: string, mn: string, en: string): string;
  (ru: React.ReactNode, mn: React.ReactNode, en: React.ReactNode): React.ReactNode;
};

interface LanguageContextType {
  lang: Language;
  language: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  t: Translations;
  tr: TrFn;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const PAGE_TITLES: Record<Language, string> = {
  ru: 'Bilimora — Энциклопедия знаний и ИИ-наставник | Амаржаргал',
  mn: 'Bilimora — Мэдлэгийн нэвтэрхий толь ба Хиймэл оюун багш | Амаржаргал',
  en: 'Bilimora — Encyclopedia of Knowledge & AI Mentor | Amarjargal',
};

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const stored = localStorage.getItem('app_language');
      if (stored === 'mn' || stored === 'ru' || stored === 'en') return stored;
    } catch {}
    return 'ru';
  });

  const setLang = (newLang: Language) => {
    setLangState(newLang);
    try {
      localStorage.setItem('app_language', newLang);
      document.documentElement.lang = newLang;
      document.title = PAGE_TITLES[newLang];
    } catch {}
  };

  const toggleLang = () => {
    setLang(lang === 'ru' ? 'mn' : lang === 'mn' ? 'en' : 'ru');
  };

  const tr = useCallback(
    (ru: React.ReactNode, mn: React.ReactNode, en: React.ReactNode) => {
      if (lang === 'mn') return mn;
      if (lang === 'en') return en;
      return ru;
    },
    [lang]
  ) as TrFn;

  useEffect(() => {
    try {
      document.documentElement.lang = lang;
      document.title = PAGE_TITLES[lang];
    } catch {}
  }, [lang]);

  return (
    <LanguageContext.Provider
      value={{
        lang,
        language: lang,
        setLang,
        toggleLang,
        t: translations[lang] || translations.ru,
        tr,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    return {
      lang: 'ru',
      language: 'ru',
      setLang: () => {},
      toggleLang: () => {},
      t: translations.ru,
      tr: ((ru: React.ReactNode) => ru) as TrFn,
    };
  }
  return context;
};
