// lib/fixedReplies.js
// Pure helpers for the fixed texts (data/safetyReplies.js, data/scriptedReplies.js,
// data/nudgeTexts.js): wording variants, the verified helpline names, word
// counts and the short typing pause before a fixed reply. No network.

import { campusSupport, inlineHelplines } from "./helplines.js";

const langOf = (lang) => (lang === "bn" ? "bn" : "en");

/**
 * Names of the verified helplines shown inline (lib/helplines.js: entries
 * without a number or check date are skipped). Numbers are not repeated in
 * the text: they are on the Support card below the reply and on /support.
 */
export function helplineNames(lang = "en") {
  const names = inlineHelplines(langOf(lang)).lines.map((l) => l.name);
  if (names.length <= 1) return names.join("");
  const and = langOf(lang) === "bn" ? " ও " : " and ";
  return `${names.slice(0, -1).join(", ")}${and}${names.at(-1)}`;
}

/**
 * Bullet for the university support service, or "" while it is not
 * configured (data/helplines.js keeps its details empty until provided).
 */
export function campusLine(lang = "en", list) {
  const campus = campusSupport(langOf(lang), list);
  if (!campus) return "";
  return langOf(lang) === "bn" ? `- বিশ্ববিদ্যালয়ের ছাত্র সহায়তা সেবা: ${campus.name}` : `- the university student support service: ${campus.name}`;
}

/**
 * Fills the placeholders of a fixed text: {helplines}, and {campus} (a whole
 * line; removed with its line break when the service is not configured).
 */
export function fillText(text, lang = "en") {
  const campus = campusLine(lang);
  return String(text ?? "")
    .replaceAll("{helplines}", helplineNames(lang))
    .replace(/\n\{campus\}/g, campus ? `\n${campus}` : "")
    .replaceAll("{campus}", campus);
}

/** All wording variants of an entry in a language, placeholders filled. */
export function variantList(entry, lang = "en") {
  const l = langOf(lang);
  const list = entry?.variants?.[l] ?? [entry?.[l] ?? entry?.en].filter((t) => typeof t === "string");
  return list.map((t) => fillText(t, l));
}

/** One variant (index out of range -> the first one). */
export function variantText(entry, lang = "en", index = 0) {
  const list = variantList(entry, lang);
  return list[Number.isInteger(index) && index >= 0 && index < list.length ? index : 0] ?? "";
}

/**
 * Random variant index in [0, count), never `last` when last is a valid
 * index (no variant twice in a row in one conversation).
 */
export function pickVariant(count, last = null, random = Math.random) {
  if (!(count > 1)) return 0;
  if (Number.isInteger(last) && last >= 0 && last < count) {
    const i = Math.min(count - 2, Math.floor(random() * (count - 1)));
    return i >= last ? i + 1 : i;
  }
  return Math.min(count - 1, Math.floor(random() * count));
}

/** Variant of the last bot message in a conversation with this fixed-text key, or null. */
export function lastFixedVariant(messages, key) {
  for (let i = (messages?.length ?? 0) - 1; i >= 0; i--) {
    const f = messages[i]?.fixed;
    if (messages[i]?.role === "bot" && f?.key === key && Number.isInteger(f.variant)) return f.variant;
  }
  return null;
}

/** Variant of the last nudge card with this trigger id in a conversation, or null. */
export function lastNudgeVariant(messages, triggerId) {
  for (let i = (messages?.length ?? 0) - 1; i >= 0; i--) {
    const n = messages[i]?.nudge;
    if (n?.id === triggerId && Number.isInteger(n.variant)) return n.variant;
  }
  return null;
}

/** Words in a text: whitespace-separated pieces with a letter or digit (markdown marks ignored). */
export function wordCount(text) {
  return String(text ?? "")
    .split(/\s+/)
    .filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

// Short typing pause (ms) before a fixed reply; none with reduced motion.
export const FIXED_DELAY_MIN_MS = 600;
export const FIXED_DELAY_MAX_MS = 900;

export function fixedReplyDelay(reducedMotion = false, random = Math.random) {
  if (reducedMotion) return 0;
  return FIXED_DELAY_MIN_MS + Math.round(random() * (FIXED_DELAY_MAX_MS - FIXED_DELAY_MIN_MS));
}
