// lib/nudgePrefs.js
// Settings > Nudges: which nudge CARDS the user wants to see. Pure.
// This is a display preference only. It never changes lib/rules.js or
// lib/triggers.js, never changes whether a message is sent to Gemini, and
// never changes a fixed safety or scripted reply. The rules still decide; a
// turned-off card is simply not shown (and not counted as shown).
// Support for serious topics (the "support" card, also the self-harm crisis
// card) and the help_request card can NOT be turned off.

export const NUDGE_PREFS_KEY = "mindbridge.nudgePrefs";

/** Setting name -> trigger ids it covers. */
export const NUDGE_PREF_GROUPS = Object.freeze({
  breakReminders: ["break", "late_night"], // G9
  tryItFirst: ["direct_answer", "direct_answer_repeat"], // G8, G2
  privacyWarnings: ["personal_info"], // G3
});

/** Always shown, whatever the settings say. */
export const ALWAYS_SHOWN = Object.freeze(["support", "help_request"]);

export const DEFAULT_NUDGE_PREFS = Object.freeze({ breakReminders: true, tryItFirst: true, privacyWarnings: true });

/** Stored value -> { breakReminders, tryItFirst, privacyWarnings } (missing or invalid = on). */
export function normalizeNudgePrefs(value) {
  const v = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  return Object.fromEntries(Object.keys(DEFAULT_NUDGE_PREFS).map((k) => [k, v[k] !== false]));
}

/** Is a card with this trigger id shown under these preferences? */
export function nudgeAllowed(triggerId, prefs) {
  if (ALWAYS_SHOWN.includes(triggerId)) return true;
  const p = normalizeNudgePrefs(prefs);
  for (const [name, ids] of Object.entries(NUDGE_PREF_GROUPS)) {
    if (ids.includes(triggerId)) return p[name];
  }
  return true;
}

/**
 * The card to show for a planned nudge: the same nudge, or null when the user
 * turned that kind off. A card that comes with a safety category is always kept.
 */
export function visibleNudge(nudge, prefs, { safety = null } = {}) {
  if (!nudge) return null;
  if (safety) return nudge;
  return nudgeAllowed(nudge.id, prefs) ? nudge : null;
}
