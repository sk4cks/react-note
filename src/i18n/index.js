import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import ko from "./locales/ko.json";
import en from "./locales/en.json";

const LANG_KEY = "lang";

/** 저장된 언어. 없으면 한국어. */
const savedLanguage = () => {
  const saved = localStorage.getItem(LANG_KEY);

  if (saved === "en" || saved === "ko") {
    return saved;
  }

  return "ko";
};

/** 화면 언어를 바꾸고 저장. */
export const changeLanguage = (language) => {
  const next = language === "en" ? "en" : "ko";

  localStorage.setItem(LANG_KEY, next);
  document.documentElement.lang = next;
  return i18n.changeLanguage(next);
};

/** 날짜 표시에 쓸 로케일. */
export const dateLocale = () => (i18n.language === "en" ? "en-US" : "ko-KR");

i18n.use(initReactI18next).init({
  resources: {
    ko: { translation: ko },
    en: { translation: en },
  },
  lng: savedLanguage(),
  fallbackLng: "ko",
  interpolation: { escapeValue: false },
});

document.documentElement.lang = i18n.language;

export default i18n;
