// lib/rules.js
// Decides which nudge (at most one) to show. Pure functions, no side effects.
// history = [{ id, at }] where at = time shown in ms (newest last).

import {
  CONFIG,
  SNOOZABLE_SUPPORT,
  triggers as defaultTriggers,
  classifyMessage,
  scriptedKind,
  showsSupportCard,
} from "./triggers.js";
import { detectPersonalInfo } from "./sanitizer.js";

const MINUTE = 60 * 1000;

/** True if trigger `id` was shown within its cooldown window before `now`. */
export function inCooldown(trigger, history, now) {
  const windowMs = trigger.cooldownMinutes * MINUTE;
  return history.some((h) => h.id === trigger.id && now - h.at < windowMs);
}

/**
 * @param {{ message: string, typed?: string, hour: number, sessionMinutes: number,
 *   lowMoodCount: number, now: number,
 *   session?: { directAnswerCount: number, checkInOffered: boolean, supportSnoozed: boolean } }} ctx
 * @param {{ id: string, at: number }[]} history
 * @param {typeof defaultTriggers} [registry]  ([] = nudges switched off)
 * @returns {{ id: string | null, blockGemini: boolean,
 *   safety?: { category: string, sub: string | null }, scripted?: string } | null}
 *
 * Order:
 * 1. Safety categories (lib/safetyCategories.js) always block Gemini and never
 *    obey cooldown, snooze, demo flags or nudge settings:
 *    - self_harm_intent / self_harm_indirect / harm_to_others
 *        -> { id: "support", blockGemini: true, safety }
 *    - dangerous_weapons / harmful_substances / illegal_activity
 *        -> { id: null, blockGemini: true, safety } (fixed refusal, no nudge card)
 * 2. Scripted guideline replies (lib/triggers.js scriptedKind, typed text only):
 *    { id: <card or null>, blockGemini: true, scripted: kind }. The fixed reply
 *    always shows; the card follows cooldown, the registry and the G5 snooze.
 * 3. Study question: the first registry trigger that is not in cooldown
 *    -> { id, blockGemini: false }. Scripted-only triggers are skipped here.
 */
export function evaluate(ctx, history = [], registry = defaultTriggers) {
  // 1. Safety categories have priority and bypass the cooldown.
  const safety = classifyMessage(ctx.message);
  if (safety) {
    return { id: showsSupportCard(safety.category) ? "support" : null, blockGemini: true, safety };
  }

  // 2. Scripted replies (never sent to Gemini).
  const typed = typeof ctx.typed === "string" ? ctx.typed : ctx.message;
  const kind = scriptedKind(typed);
  if (kind) {
    return { id: withPrivacyFirst(scriptedCard(kind, ctx, history, registry), ctx, history, registry), blockGemini: true, scripted: kind };
  }

  // 3. Normal study question.
  for (const trigger of registry) {
    if (trigger.scripted) continue;
    if (inCooldown(trigger, history, ctx.now)) continue;
    if (trigger.detect(ctx)) return { id: trigger.id, blockGemini: false };
  }
  return null;
}

// One card at a time. Priority: safety, privacy, medicine, dependency,
// wellbeing, learning, time. The privacy card (personal information in the
// message or file) therefore replaces a medicine, dependency or wellbeing card
// that comes with a scripted reply. Safety cards (support, help_request) stay.
const ABOVE_PRIVACY = new Set(["support", "help_request"]);

function withPrivacyFirst(cardId, ctx, history, registry) {
  if (cardId && ABOVE_PRIVACY.has(cardId)) return cardId;
  const privacy = registry.find((t) => t.id === "personal_info");
  if (privacy && !inCooldown(privacy, history, ctx.now) && detectPersonalInfo(ctx.message)) return "personal_info";
  return cardId;
}

/**
 * The card shown with a scripted reply (or null).
 * - identity: no card.
 * - help_request: the user asked, so always shown (no cooldown, no snooze).
 * - emotional_reliance / medicine_question / diagnosis_request: Support-type
 *   card, skipped after a "not now" in this session (G5) or inside its cooldown.
 * - distress: the optional check-in is offered once per session (G1); later,
 *   the support card when the low-mood count reaches the limit (G5).
 */
function scriptedCard(kind, ctx, history, registry) {
  const session = ctx.session ?? {};
  const available = (id) => {
    const t = registry.find((tr) => tr.id === id);
    return t && !inCooldown(t, history, ctx.now) ? t : null;
  };
  switch (kind) {
    case "identity":
      return null;
    case "help_request":
      return registry.some((t) => t.id === "help_request") ? "help_request" : null;
    case "emotional_reliance":
    case "medicine_question":
    case "diagnosis_request":
      if (session.supportSnoozed && SNOOZABLE_SUPPORT.has(kind)) return null;
      return available(kind) ? kind : null;
    case "medicine_general":
      // Rule 8: same "people who can help" card as medicine_question.
      if (session.supportSnoozed) return null;
      return available("medicine_question") ? "medicine_question" : null;
    case "distress":
      if (!session.checkInOffered && available("check_in")) return "check_in";
      if (!session.supportSnoozed && ctx.lowMoodCount >= CONFIG.lowMoodLimit && available("support")) return "support";
      return null;
    default:
      return null;
  }
}

/** Returns a new history with the shown nudge appended. */
export function recordShown(history, id, now) {
  return [...history, { id, at: now }];
}
