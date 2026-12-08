// lib/checkIn.js
// G1 optional check-in: pure helpers plus load/save on a storage object
// (sessionStorage / localStorage in the browser, a fake one in tests).
// Nothing here calls the network, and there is deliberately no total, no
// rating and no interpretation of the answers.
//
// Answers: while the check-in runs they are kept in sessionStorage (this tab
// only). When the closing message appears they are deleted, unless the user
// ticked "Keep my answers on this device" (then they move to localStorage).
//
// The closing message: chooseEnding() picks ONE of three wordings
// (data/scriptedReplies.js checkIn.endings). This is a routing rule for
// wording only, not an assessment. Which wording was picked is never shown,
// stored, logged or sent: the chat message keeps only the text, its variant
// index (for the no-repeat rule) and its buttons.

import { checkIn } from "../data/scriptedReplies.js";
import { pickVariant, variantList, variantText } from "./fixedReplies.js";

// ---------------------------------------------------------------------------
// Routing config (G1). Edit here only.
//
//  heavier: two or more answers in HEAVY_ANSWERS, OR the "no one to talk to"
//           signal (NO_ONE_QUESTION answered with one of NO_ONE_CHOICES).
//           Checked first, so the support options also appear when the user
//           stopped early after giving that signal (G4, G5).
//  partial: fewer than all questions answered (skipped or stopped early).
//  lighter: everything else (all answered, no signal above).
//
// HEAVY_ANSWERS lists the answer per question that counts here. For the
// "how often" questions about strain this is "Most days"; for "how often did
// you feel supported" it is "Not at all" ("Most days" there is not heavy).
// ---------------------------------------------------------------------------
export const ROUTING = Object.freeze({
  HEAVY_ANSWERS: Object.freeze({ tired: "most", sleep: "most", workload: "most", supported: "none" }),
  HEAVY_MIN: 2,
  NO_ONE_QUESTION: "someone",
  NO_ONE_CHOICES: Object.freeze(["nobody", "not_really"]),
});

export const ENDINGS = Object.freeze(["lighter", "heavier", "partial"]);

// Buttons under each closing message (components/Message.js ReplyButtons).
// The heavier one also gets the Support card with the verified helplines
// (nudge "support" with `lines`); its "Not now" is the card's own button.
export const ENDING_BUTTONS = Object.freeze({
  lighter: Object.freeze(["study_plan", "ways", "done"]),
  heavier: Object.freeze(["study_plan"]),
  partial: Object.freeze(["continue_check_in", "study_plan", "done"]),
});

/** Key of the fixed-text rotation: ONE key for all closing wordings. */
export const ENDING_FIXED_KEY = "checkin.end";

export const CHECKIN_KEY = "mindbridge.checkIn"; // localStorage, only with "keep"
export const CHECKIN_DRAFT_KEY = "mindbridge.checkInDraft"; // sessionStorage, until the end

const QUESTION_IDS = checkIn.questions.map((q) => q.id);

/** Answer choices of a question (its own list, or the shared one). */
export function choicesFor(questionId) {
  const q = checkIn.questions.find((x) => x.id === questionId);
  return q?.choices ?? checkIn.choices;
}

/** Keeps only known question ids with a known choice (skipped questions are left out). */
export function cleanAnswers(answers) {
  const out = {};
  if (!answers || typeof answers !== "object") return out;
  for (const id of QUESTION_IDS) {
    if (choicesFor(id).some((c) => c.id === answers[id])) out[id] = answers[id];
  }
  return out;
}

/** G5: "Nobody" or "Not really" to "someone you could talk to" is the user's own signal. */
export function nobodyToTalkTo(answers) {
  return ROUTING.NO_ONE_CHOICES.includes(cleanAnswers(answers)[ROUTING.NO_ONE_QUESTION]);
}

/**
 * Which closing wording to show. Wording only: never shown, stored or sent.
 * @returns {"lighter" | "heavier" | "partial"}
 */
export function chooseEnding(answers) {
  const a = cleanAnswers(answers);
  const heavy = Object.entries(ROUTING.HEAVY_ANSWERS).filter(([id, choice]) => a[id] === choice).length;
  if (heavy >= ROUTING.HEAVY_MIN || nobodyToTalkTo(a)) return "heavier";
  if (Object.keys(a).length < QUESTION_IDS.length) return "partial";
  return "lighter";
}

/** Index of the first question without an answer (0 if none answered). */
export function firstOpenQuestion(answers) {
  const a = cleanAnswers(answers);
  const i = QUESTION_IDS.findIndex((id) => !(id in a));
  return i === -1 ? 0 : i;
}

/**
 * The closing bot message (no chat text, no answers, no wording name).
 * @param {{ answers: object, lang: "en" | "bn", lastVariant?: number | null,
 *   supportSnoozed?: boolean, random?: () => number }} input
 *   supportSnoozed: the user pressed "Not now" on a non-serious Support card in
 *   this session (G5): the heavier wording then comes without the card, with
 *   a "Ways to reach people" button instead.
 */
export function closingMessage({ answers, lang, lastVariant = null, supportSnoozed = false, random = Math.random }) {
  const l = lang === "bn" ? "bn" : "en";
  const ending = chooseEnding(answers);
  const entry = checkIn.endings[ending];
  const variant = pickVariant(variantList(entry, l).length, lastVariant, random);
  const card = ending === "heavier" && !supportSnoozed;
  return {
    role: "bot",
    text: variantText(entry, l, variant),
    replyActions: card ? [...ENDING_BUTTONS.heavier] : ending === "heavier" ? ["study_plan", "ways"] : [...ENDING_BUTTONS[ending]],
    replyLang: l,
    fixed: { key: ENDING_FIXED_KEY, variant },
    nudge: card ? { id: "support", choice: null, pending: false, lang: l, lines: true } : null,
  };
}

// ---------------------------------------------------------------------------
// Storage. `storage` is passed in (window.sessionStorage / localStorage in the
// browser). Every call survives a blocked storage.
// ---------------------------------------------------------------------------

/** Draft answers while the check-in runs (sessionStorage). */
export function saveDraft(session, answers) {
  try {
    session?.setItem(CHECKIN_DRAFT_KEY, JSON.stringify(cleanAnswers(answers)));
  } catch {
    // storage blocked: the answers live in memory only
  }
}

export function loadDraft(session) {
  try {
    const raw = session?.getItem(CHECKIN_DRAFT_KEY);
    return raw ? cleanAnswers(JSON.parse(raw)) : {};
  } catch {
    return {};
  }
}

export function clearDraft(session) {
  try {
    session?.removeItem(CHECKIN_DRAFT_KEY);
  } catch {
    // storage blocked
  }
}

/** Saves the answers locally with the date only (YYYY-MM-DD). Only with "keep". */
export function saveAnswers(storage, answers, now = Date.now()) {
  try {
    const date = new Date(now).toISOString().slice(0, 10);
    storage?.setItem(CHECKIN_KEY, JSON.stringify({ date, answers: cleanAnswers(answers) }));
  } catch {
    // storage blocked: nothing is kept
  }
}

/** @returns {{ date: string, answers: object } | null} */
export function loadAnswers(storage) {
  try {
    const raw = storage?.getItem(CHECKIN_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw);
    return { date: typeof v?.date === "string" ? v.date : "", answers: cleanAnswers(v?.answers) };
  } catch {
    return null;
  }
}

export function clearAnswers(storage) {
  try {
    storage?.removeItem(CHECKIN_KEY);
  } catch {
    // storage blocked
  }
}

/** "Clear my answers" (Settings > Data): kept answers and any draft. */
export function clearAllAnswers(local, session) {
  clearAnswers(local);
  clearDraft(session);
}

/**
 * Called when the closing message appears: the draft is always deleted; the
 * answers are kept in localStorage only when `keep` is on, otherwise any
 * earlier kept answers are deleted too.
 */
export function settleAnswers({ local, session, answers, keep = false, now = Date.now() }) {
  clearDraft(session);
  if (keep) saveAnswers(local, answers, now);
  else clearAnswers(local);
}
