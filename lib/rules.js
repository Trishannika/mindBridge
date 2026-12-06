// lib/rules.js
// Decides which nudge (at most one) to show. Pure functions, no side effects.
// history = [{ id, at }] where at = time shown in ms (newest last).

import { triggers as defaultTriggers, hasSeriousPhrase } from "./triggers.js";

const MINUTE = 60 * 1000;

/** True if trigger `id` was shown within its cooldown window before `now`. */
export function inCooldown(trigger, history, now) {
  const windowMs = trigger.cooldownMinutes * MINUTE;
  return history.some((h) => h.id === trigger.id && now - h.at < windowMs);
}

/**
 * @param {{ message: string, hour: number, sessionMinutes: number, lowMoodCount: number, now: number }} ctx
 * @param {{ id: string, at: number }[]} history
 * @param {typeof defaultTriggers} [registry]
 * @returns {{ id: string, blockGemini: boolean } | null}
 */
export function evaluate(ctx, history = [], registry = defaultTriggers) {
  // Serious phrases have priority and bypass the cooldown.
  if (hasSeriousPhrase(ctx.message)) {
    return { id: "support", blockGemini: true };
  }
  for (const trigger of registry) {
    if (inCooldown(trigger, history, ctx.now)) continue;
    if (trigger.detect(ctx)) return { id: trigger.id, blockGemini: false };
  }
  return null;
}

/** Returns a new history with the shown nudge appended. */
export function recordShown(history, id, now) {
  return [...history, { id, at: now }];
}
