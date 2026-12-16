import i18next from "i18next";
import en from "./src/locales/en/common.json";
import zh from "./src/locales/zh-CN/common.json";
import ms from "./src/locales/ms/common.json";
i18next.init({
  lng: localStorage.language || "en",
  fallbackLng: "en",
  initAsync: false,
  keySeparator: false,
  resources: {
    en: { translation: en },
    "zh-CN": { translation: zh },
    ms: { translation: ms },
  },
});
export const tx = (s: string) => String(i18next.t(s));
