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
// - safety layer v2 (lib/safetyCategories.js): any safety category blocks
//   Gemini; `safety` tells the caller which fixed reply to show.
//   The low-mood counter only counts what the user typed.
// Gemini never takes part in this decision.

import { evaluate } from "./rules.js";
import { isDirectAnswerRequest, isLowMoodMessage } from "./triggers.js";
import { EMPTY_SESSION, afterTurn, normalizeSession } from "./sessionState.js";
import { replyLang } from "./textNormalize.js";

function parseOptionalNumber(value) {
  if (value === "" || value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/**
 * @param {{ text: string, now: number, sessionStart: number, lowMoodCount: number,
 *   nudgeHistory: {id: string, at: number}[], fakeHour?: string, fakeSession?: string,
 *   localHour?: number, attachmentText?: string, session?: object, uiLang?: "bn" | "en" }} input
 *   localHour: only for tests; default is the browser clock.
 *   attachmentText: raw text of an attached file (checked, not stored).
 *   session: browser-session counters (lib/sessionState.js).
 *   uiLang: fallback language for mixed text (G10).
 *   chatNudges: ids of the cards already shown in THIS chat (rule 1: once per chat).
 * @returns {{ ctx: object, nudge: {id: string, blockGemini: boolean} | null,
 *   blockGemini: boolean, safety: {category: string, sub: string | null} | null,
 *   scripted: string | null, lang: "bn" | "en", nextLowMoodCount: number, nextSession: object }}
 *   nudge is null when no card is shown (also for the refusal categories).
 *   scripted: kind of fixed reply (data/scriptedReplies.js), never sent to Gemini.
 *   lang: language of the fixed reply and the card (message language, G10).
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
  session = EMPTY_SESSION,
  uiLang = "en",
  chatNudges = [],
}) {
  const count = lowMoodCount + (isLowMoodMessage(text) ? 1 : 0);
  const directAnswer = isDirectAnswerRequest(text);
  const current = normalizeSession(session);
  const sessionNow = { ...current, directAnswerCount: current.directAnswerCount + (directAnswer ? 1 : 0) };
  const ctx = {
    // The rules see the typed message plus any attached file text.
    message: attachmentText ? `${text}
${attachmentText}` : text,
    hour: parseOptionalNumber(fakeHour) ?? localHour ?? new Date(now).getHours(),
    sessionMinutes: parseOptionalNumber(fakeSession) ?? Math.floor((now - sessionStart) / 60000),
    // Guideline rules (scripted replies) look only at what the user typed.
    typed: text,
    lowMoodCount: count,
    now,
    session: sessionNow,
    chatNudges: Array.isArray(chatNudges) ? chatNudges : [],
  };
  const result = evaluate(ctx, nudgeHistory);
  const nudge = result?.id ? { id: result.id, blockGemini: result.blockGemini } : null;
  return {
    ctx,
    nudge,
    safety: result?.safety ?? null,
    scripted: result?.scripted ?? null,
    lang: replyLang(text, uiLang),
    // Serious phrase: the message never leaves the browser (no Gemini call).
    blockGemini: result?.blockGemini === true,
    // After the support nudge is shown, the low-mood count starts again.
    nextLowMoodCount: nudge?.id === "support" ? 0 : count,
    nextSession: afterTurn(current, { directAnswer, nudgeId: nudge?.id ?? null }),
  };
}
