import { createContext, useContext, useEffect, useState } from 'react';
import { setApiLanguage } from '../api/client.js';
import { ui } from '../i18n/ui.js';

const LanguageContext = createContext(null);

function getInitialLang() {
  const stored = localStorage.getItem('lang');
  return stored === 'hi' ? 'hi' : 'en';
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(getInitialLang);

  useEffect(() => {
    localStorage.setItem('lang', lang);
    document.documentElement.lang = lang;
    setApiLanguage(lang);
  }, [lang]);

  function setLang(nextLang) {
    setLangState(nextLang === 'hi' ? 'hi' : 'en');
  }

  function t(key, params = {}) {
    const dict = ui[lang] ?? ui.en;
    const template = dict[key] ?? ui.en[key] ?? key;
    return template.replace(/\{(\w+)\}/g, (_match, name) =>
      params[name] !== undefined ? String(params[name]) : `{${name}}`,
    );
  }

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
