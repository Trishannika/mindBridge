// lib/sessionState.js
// Per-browser-session counters for the guideline rules. Pure helpers plus a
// small load/save on sessionStorage (passed in, so tests use a fake storage).
// Nothing here is logged or sent anywhere. A new browser session (new tab or
// the tab was closed) starts again from EMPTY_SESSION.
//
// directAnswerCount: direct-answer requests in this session (G2)
// checkInOffered:    the optional check-in card was offered (G1, once per session)
// supportSnoozed:    the user pressed "not now" on a non-serious Support card (G5)

import { SNOOZABLE_SUPPORT } from "./triggers.js";

export const SESSION_KEY = "mindbridge.session";

export const EMPTY_SESSION = Object.freeze({
  directAnswerCount: 0,
  checkInOffered: false,
  supportSnoozed: false,
});

/** Any stored value becomes a valid session (unknown fields are dropped). */
export function normalizeSession(value) {
  const v = value && typeof value === "object" ? value : {};
  const n = Number(v.directAnswerCount);
  return {
    directAnswerCount: Number.isInteger(n) && n > 0 ? n : 0,
    checkInOffered: v.checkInOffered === true,
    supportSnoozed: v.supportSnoozed === true,
  };
}

/** Reads the session counters from sessionStorage (EMPTY_SESSION if none). */
export function loadSession(storage) {
  try {
    const raw = storage?.getItem(SESSION_KEY);
    return raw ? normalizeSession(JSON.parse(raw)) : { ...EMPTY_SESSION };
  } catch {
    return { ...EMPTY_SESSION };
  }
}

export function saveSession(storage, session) {
  try {
    storage?.setItem(SESSION_KEY, JSON.stringify(normalizeSession(session)));
  } catch {
    // storage blocked: counters live in memory only
  }
}

/** Session after one turn. */
export function afterTurn(session, { directAnswer = false, nudgeId = null } = {}) {
  const s = normalizeSession(session);
  return {
    ...s,
    directAnswerCount: s.directAnswerCount + (directAnswer ? 1 : 0),
    checkInOffered: s.checkInOffered || nudgeId === "check_in",
  };
}

/** True if this card choice switches off non-serious Support cards (G5). */
export function shouldSnooze(nudge, choice) {
  return choice === "not_now" && Boolean(nudge) && !nudge.crisis && SNOOZABLE_SUPPORT.has(nudge.id);
}

export function snoozeSupport(session) {
  return { ...normalizeSession(session), supportSnoozed: true };
}
