// lib/chatTurn.js
// The rule step of ONE chat turn on the home page, as a pure function so it can
// be unit-tested (lib/chatTurn.test.mjs). components/ChatView.js calls it for
// every user message. Behaviour is the same as before this file existed:
// - local hour from the browser clock (or the ?debug=1 fake hour)
// - session minutes from the browser session start (or the fake value)
// - low-mood counter +1 for a low-mood message, reset to 0 after a support nudge
// - cooldown history is passed to lib/rules.js evaluate()
// - an attached file's RAW text (before masking; checked here in the browser,
//   not stored) is checked too: a serious phrase blocks Gemini and shows only
//   the Support card; personal information shows the personal_info nudge.
//   The low-mood counter only counts what the user typed.
// Gemini never takes part in this decision.

import { evaluate } from "./rules.js";
import { isLowMoodMessage } from "./triggers.js";

function parseOptionalNumber(value) {
  if (value === "" || value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/**
 * @param {{ text: string, now: number, sessionStart: number, lowMoodCount: number,
 *   nudgeHistory: {id: string, at: number}[], fakeHour?: string, fakeSession?: string,
 *   localHour?: number, attachmentText?: string }} input
 *   localHour: only for tests; default is the browser clock.
 *   attachmentText: raw text of an attached file (checked, not stored).
 * @returns {{ ctx: object, nudge: {id: string, blockGemini: boolean} | null,
 *   blockGemini: boolean, nextLowMoodCount: number }}
 */
export function planTurn({
  text,
  now,
  sessionStart,
  lowMoodCount,
  nudgeHistory,
  fakeHour = "",
  fakeSession = "",
  localHour,
  attachmentText = "",
}) {
  const count = lowMoodCount + (isLowMoodMessage(text) ? 1 : 0);
  const ctx = {
    // The rules see the typed message plus any attached file text.
    message: attachmentText ? `${text}
${attachmentText}` : text,
    hour: parseOptionalNumber(fakeHour) ?? localHour ?? new Date(now).getHours(),
    sessionMinutes: parseOptionalNumber(fakeSession) ?? Math.floor((now - sessionStart) / 60000),
    lowMoodCount: count,
    now,
  };
  const nudge = evaluate(ctx, nudgeHistory);
  return {
    ctx,
    nudge,
    // Serious phrase: the message never leaves the browser (no Gemini call).
    blockGemini: nudge?.blockGemini === true,
    // After the support nudge is shown, the low-mood count starts again.
    nextLowMoodCount: nudge?.id === "support" ? 0 : count,
  };
}
