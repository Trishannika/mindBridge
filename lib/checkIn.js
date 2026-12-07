// lib/checkIn.js
// G1 optional check-in: pure helpers plus load/save on a storage object
// (localStorage in the browser, a fake one in tests). Answers stay ONLY in
// this browser and can be cleared. Nothing here calls the network, and there
// is deliberately no score, no total and no interpretation of the answers.

import { checkIn } from "../data/scriptedReplies.js";

export const CHECKIN_KEY = "mindbridge.checkIn";

const QUESTION_IDS = checkIn.questions.map((q) => q.id);
const CHOICE_IDS = checkIn.choices.map((c) => c.id);

/** Keeps only known question ids with a known choice (skipped questions are left out). */
export function cleanAnswers(answers) {
  const out = {};
  if (!answers || typeof answers !== "object") return out;
  for (const id of QUESTION_IDS) {
    if (CHOICE_IDS.includes(answers[id])) out[id] = answers[id];
  }
  return out;
}

/** G5: the answer "Not at all" to "someone you could talk to" is the user's own signal. */
export function nobodyToTalkTo(answers) {
  return cleanAnswers(answers).someone === "none";
}

/** Saves the answers locally with the date only (YYYY-MM-DD). */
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
