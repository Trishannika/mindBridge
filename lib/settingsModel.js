// lib/settingsModel.js
// The Settings dialog (components/SettingsDialog.js): categories and rows, as
// plain data so tests can check that no setting was dropped. Pure.
//
// `key` is the localStorage key a row reads and writes. These are the SAME
// keys as before the redesign (components/appStore.js UI_KEYS,
// lib/localStore.js KEYS), so saved settings keep working. Two keys are new: mindbridge.langPref ("auto" language) and
// mindbridge.nudgePrefs (lib/nudgePrefs.js).
//
// `when` limits a row to some sessions:
//   "demo"    persona demo sessions only
//   "account" real accounts only (never demo sessions)
//
// There are no statistics settings: no nudge or chat data is stored on the
// server (only the account email and a password hash).

import { NUDGE_PREFS_KEY } from "./nudgePrefs.js";

export const APP_VERSION = "0.1.0"; // keep in step with package.json (tested)

export const SETTINGS_CATEGORIES = ["general", "learning", "nudges", "privacy", "data", "account", "about"];

export const SETTINGS_ROWS = Object.freeze({
  general: [
    { id: "theme", control: "select", key: "mindbridge.theme", options: ["system", "light", "dark"], default: "system" },
    { id: "language", control: "select", key: "mindbridge.lang", alsoKey: "mindbridge.langPref", options: ["auto", "bn", "en"] },
    { id: "responseLength", control: "select", key: "mindbridge.responseStyle", options: ["short", "balanced", "detailed"], default: "balanced" },
    { id: "responseTone", control: "select", key: "mindbridge.responseStyle", options: ["friendly", "formal"], default: "friendly" },
    { id: "textSize", control: "select", key: "mindbridge.textSize", options: ["small", "medium", "large"], default: "medium" },
  ],
  learning: [{ id: "learningSupport", control: "switch", key: "mindbridge.learningSupport", default: true }],
  nudges: [
    { id: "breakReminders", control: "switch", key: NUDGE_PREFS_KEY, default: true },
    { id: "tryItFirst", control: "switch", key: NUDGE_PREFS_KEY, default: true },
    { id: "privacyWarnings", control: "switch", key: NUDGE_PREFS_KEY, default: true },
    // Support for serious topics: shown as an "always on" row, no control.
    { id: "supportAlways", control: "readonly", alwaysOn: true },
    { id: "whyNudges", control: "link", href: "/welcome#basis" },
  ],
  privacy: [
    // What the server stores: a plain statement, no control.
    { id: "storedData", control: "readonly" },
    { id: "imageWarnings", control: "readonly", alwaysOn: true },
    { id: "privacyPage", control: "link", href: "/privacy" },
  ],
  data: [
    { id: "exportJson", control: "button" },
    { id: "exportMarkdown", control: "button" },
    { id: "clearMine", control: "button", danger: true, confirm: true },
    { id: "clearDevice", control: "button", danger: true, confirm: true },
    // G1: check-in answers kept with "Keep my answers on this device" (lib/checkIn.js).
    { id: "clearCheckIn", control: "button", key: "mindbridge.checkIn" },
    { id: "resetDemo", control: "button", when: "demo" },
  ],
  account: [
    { id: "who", control: "readonly" },
    { id: "logout", control: "button" },
    { id: "deleteAccount", control: "button", danger: true, confirm: true, when: "account" },
  ],
  about: [
    { id: "version", control: "readonly" },
    { id: "aboutPage", control: "link", href: "/welcome" },
    { id: "supportPage", control: "link", href: "/support" },
    { id: "aboutNote", control: "note" },
    // Diagnostics: one tiny Gemini request (GET /api/gemini-check), result shown inline.
    { id: "geminiCheck", control: "button" },
  ],
});

/**
 * Rows of a category for this session.
 * @param {string} category
 * @param {{ kind?: "account" | "demo" | null }} who
 */
export function visibleRows(category, { kind = null } = {}) {
  return (SETTINGS_ROWS[category] ?? []).filter((row) => {
    if (row.when === "demo") return kind === "demo";
    if (row.when === "account") return kind === "account";
    return true;
  });
}

/** Next category for the arrow keys (wraps around). */
export function moveCategory(current, key) {
  const i = Math.max(0, SETTINGS_CATEGORIES.indexOf(current));
  const n = SETTINGS_CATEGORIES.length;
  if (key === "ArrowDown" || key === "ArrowRight") return SETTINGS_CATEGORIES[(i + 1) % n];
  if (key === "ArrowUp" || key === "ArrowLeft") return SETTINGS_CATEGORIES[(i - 1 + n) % n];
  if (key === "Home") return SETTINGS_CATEGORIES[0];
  if (key === "End") return SETTINGS_CATEGORIES[n - 1];
  return current;
}
