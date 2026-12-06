// lib/demo.js
// Pure helper for the Demo page. Runs the REAL rules (lib/rules.js evaluate)
// over a persona's scripted steps. Nothing here is hard-coded per persona and
// nothing calls Gemini or the network.
//
// State carried between steps exactly like components/ChatView.js:
// - low-mood count (+1 per low-mood message, reset after a support nudge)
// - nudge history (for cooldowns)

import { evaluate, recordShown } from "./rules.js";
import { triggers, isLowMoodMessage, hasSeriousPhrase } from "./triggers.js";

const BASE_NOW = Date.UTC(2026, 0, 1, 0, 0, 0); // fixed, only differences matter
const MINUTE = 60 * 1000;

/**
 * @param {{ steps: { user: {en: string, bn: string}, ctx: { hour: number, sessionMinutes: number } }[] }} persona
 * @param {"en" | "bn"} lang
 * @returns {{ message: string, ctx: object, matched: string[], lowMoodMessage: boolean,
 *   serious: boolean, nudge: { id: string, blockGemini: boolean } | null }[]}
 */
export function runPersona(persona, lang = "en") {
  let lowMoodCount = 0;
  let history = [];
  return persona.steps.map((step) => {
    const message = step.user[lang] ?? step.user.en;
    const lowMoodMessage = isLowMoodMessage(message);
    const count = lowMoodCount + (lowMoodMessage ? 1 : 0);
    const ctx = {
      message,
      hour: step.ctx.hour,
      sessionMinutes: step.ctx.sessionMinutes,
      lowMoodCount: count,
      now: BASE_NOW + step.ctx.sessionMinutes * MINUTE,
    };
    const nudge = evaluate(ctx, history);
    // "Detected flags": every trigger whose condition is true for this step,
    // before priority and cooldown pick at most one.
    const matched = triggers.filter((t) => t.detect(ctx)).map((t) => t.id);

    if (nudge) history = recordShown(history, nudge.id, ctx.now);
    lowMoodCount = nudge?.id === "support" ? 0 : count;

    return { message, ctx, matched, lowMoodMessage, serious: hasSeriousPhrase(message), nudge };
  });
}
