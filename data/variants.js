// data/variants.js
// Every fixed reply and nudge text has 3 wording variants (same meaning,
// different phrasing). `en` / `bn` stay the FIRST variant as a plain string,
// so code that reads entry.en (for example /api/nudge, which only knows the
// approved text) keeps working. The browser picks a variant with
// lib/fixedReplies.js (never the same one twice in a row in a conversation).

/**
 * @param {{ en: string[], bn: string[] }} list  three variants per language
 * @returns {{ en: string, bn: string, variants: { en: string[], bn: string[] } }}
 */
export function variants({ en, bn }) {
  return { en: en[0], bn: bn[0], variants: { en, bn } };
}
