import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./locales/en.json";
import rw from "./locales/rw.json";
import fr from "./locales/fr.json";

export const LANGUAGES = [
  { code: "en", short: "EN", label: "English" },
  { code: "rw", short: "RW", label: "Kinyarwanda" },
  { code: "fr", short: "FR", label: "Français" },
];

const saved = (() => { try { return localStorage.getItem("baraka.lang"); } catch { return null; } })();

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, rw: { translation: rw }, fr: { translation: fr } },
  lng: LANGUAGES.some((l) => l.code === saved) ? saved : "en",
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});
i18n.on("languageChanged", (lng) => {
  try { localStorage.setItem("baraka.lang", lng); } catch { /* ignore */ }
  document.documentElement.lang = lng;
});
export default i18n;
