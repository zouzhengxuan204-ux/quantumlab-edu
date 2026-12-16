export const lang = ["en", "zh-CN", "ms"].indexOf(
  localStorage.getItem("language") || "en",
);
export function tr(en: string, zh: string, ms: string) {
  return [en, zh, ms][lang] || en;
}
document.documentElement.lang = ["en", "zh-CN", "ms"][lang] || "en";
