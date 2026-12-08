// lib/theme.js
// Theme rules, shared by the store (components/appStore.js), Settings and the
// inline boot script in app/layout.js. No React, no DOM at import time.
//
// - Dark is the default: with nothing stored, every page opens dark,
//   whatever the device prefers.
// - The choice is kept in localStorage under the existing key
//   "mindbridge.theme" (JSON: "dark" | "light" | "system"). "system" follows
//   the device only when the user picked it in Settings.
// - The boot script sets data-theme on <html> before first paint, so there
//   is no flash of the wrong theme (also for logged-out visitors).

export const THEME_KEY = "mindbridge.theme";
export const DEFAULT_THEME = "dark";
export const THEME_PREFS = ["dark", "light", "system"];

/** Stored JSON value -> preference. Anything unknown or empty -> "dark". */
export function themePrefFrom(stored) {
  return THEME_PREFS.includes(stored) ? stored : DEFAULT_THEME;
}

/** Preference + whether the device prefers dark -> "dark" | "light". */
export function resolveTheme(pref, systemPrefersDark) {
  const p = themePrefFrom(pref);
  if (p === "system") return systemPrefersDark ? "dark" : "light";
  return p;
}

/** The other theme (for the top-bar toggle). */
export function nextTheme(theme) {
  return theme === "dark" ? "light" : "dark";
}

// Inline script in <head> (runs before the body is painted): theme, language
// and text size. Kept small and dependency-free; mirrors the functions above.
export const BOOT_SCRIPT =
  `try{var d=document.documentElement,g=function(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},` +
  `t=g("${THEME_KEY}");if(t!=="light"&&t!=="dark"&&t!=="system")t="${DEFAULT_THEME}";` +
  `if(t==="system")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";` +
  `d.setAttribute("data-theme",t);d.style.colorScheme=t;` +
  `if(g("mindbridge.lang")==="bn")d.lang="bn";` +
  `var z={small:"0.9",large:"1.15"}[g("mindbridge.textSize")];if(z)d.style.setProperty("--ui-scale",z)}catch(e){}`;
