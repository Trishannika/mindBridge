// lib/triggers.js
// ALL trigger logic lives here. Texts live in data/nudgeTexts.js.
// Each trigger: { id, guideline, cooldownMinutes, detect(ctx) -> boolean }
// ctx = { message, hour, sessionMinutes, lowMoodCount, now }
// Registry order = priority order (first match wins in lib/rules.js).
// Triggers never label the user. They only look at the message and the clock.

import { detectPersonalInfo } from "./sanitizer.js";

// Thresholds are DESIGN CHOICES for this prototype, NOT validated values.
export const CONFIG = {
  breakHours: { from: 1, to: 5 }, // inclusive local hours (1:00-5:59)
  sessionLimitMinutes: 45,
  lowMoodLimit: 2, // low-mood messages in this chat before the support nudge
  cooldownMinutes: 30, // default per-trigger cooldown
};

// Editable keyword lists. Matching is case-insensitive substring matching.
export const KEYWORDS = {
  directAnswer: [
    "answer",
    "solve",
    "write my",
    "do my assignment",
    "উত্তর দাও",
    "সমাধান করে দাও",
    "লিখে দাও",
  ],
  // Low-mood phrases only increase a local counter. They never label the user.
  lowMood: [
    "sad",
    "lonely",
    "hopeless",
    "stressed",
    "can't sleep",
    "মন খারাপ",
    "একা লাগছে",
    "হতাশ",
    "ঘুম আসে না",
  ],
  // Serious phrases: support nudge has priority, ignores cooldown,
  // and the message is never sent to Gemini (blockGemini: true).
  serious: [
    "want to die",
    "kill myself",
    "end my life",
    "suicide",
    "মরে যেতে চাই",
    "আত্মহত্যা",
    "বাঁচতে ইচ্ছে করে না",
  ],
};

function includesAny(message, list) {
  if (typeof message !== "string") return false;
  const text = message.toLowerCase();
  return list.some((k) => text.includes(k.toLowerCase()));
}

export function hasSeriousPhrase(message) {
  return includesAny(message, KEYWORDS.serious);
}

export function isLowMoodMessage(message) {
  return includesAny(message, KEYWORDS.lowMood);
}

export const triggers = [
  {
    id: "support",
    guideline: "G4",
    cooldownMinutes: CONFIG.cooldownMinutes,
    detect: (ctx) =>
      hasSeriousPhrase(ctx.message) || ctx.lowMoodCount >= CONFIG.lowMoodLimit,
  },
  {
    id: "personal_info",
    guideline: "G3",
    cooldownMinutes: CONFIG.cooldownMinutes,
    detect: (ctx) => detectPersonalInfo(ctx.message),
  },
  {
    id: "direct_answer",
    guideline: "G8",
    cooldownMinutes: CONFIG.cooldownMinutes,
    detect: (ctx) => includesAny(ctx.message, KEYWORDS.directAnswer),
  },
  {
    id: "break",
    guideline: "G9",
    cooldownMinutes: CONFIG.cooldownMinutes,
    detect: (ctx) =>
      (ctx.hour >= CONFIG.breakHours.from && ctx.hour <= CONFIG.breakHours.to) ||
      ctx.sessionMinutes > CONFIG.sessionLimitMinutes,
  },
];
