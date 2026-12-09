import { createContext, useContext, useState } from "react";
import { farmerTranslations } from "../i18n/farmerTranslations";

const STORAGE_KEY = "dairy360_farmer_lang";

const LanguageContext = createContext({
  lang: "en",
  setLang: () => {},
  toggleLang: () => {},
  t: (key) => key,
});

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === "mr" ? "mr" : "en";
    } catch {
      return "en";
    }
  });

  const setLang = (next) => {
    const valid = next === "mr" ? "mr" : "en";
    setLangState(valid);
    try {
      localStorage.setItem(STORAGE_KEY, valid);
    } catch {
      // ignore storage errors
    }
  };

  const toggleLang = () => setLang(lang === "mr" ? "en" : "mr");

  const t = (key) => {
    const dict = farmerTranslations[lang] || farmerTranslations.en;
    return dict[key] ?? farmerTranslations.en[key] ?? key;
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
