// lib/eventValidation.js
// Pure validation for anonymous nudge events. No I/O. Unit-tested.
// Accepts exactly { sessionId, triggerId, action }. Any extra field is rejected,
// so chat text or identifiers can never slip into the database.

import { triggers } from "./triggers.js";

export const TRIGGER_IDS = Object.freeze(triggers.map((t) => t.id));
export const ACTIONS = Object.freeze(["shown", "thanks", "not_now", "why"]);

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value) {
  return typeof value === "string" && UUID_RE.test(value);
}

function isPlainObject(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

function hasExactKeys(obj, keys) {
  const own = Object.keys(obj);
  return own.length === keys.length && keys.every((k) => Object.hasOwn(obj, k));
}

/**
 * @returns {{ ok: true, value: { sessionId: string, triggerId: string, action: string } } | { ok: false }}
 */
export function validateEvent(body) {
  if (!isPlainObject(body) || !hasExactKeys(body, ["sessionId", "triggerId", "action"])) {
    return { ok: false };
  }
  const { sessionId, triggerId, action } = body;
  if (!isUuid(sessionId)) return { ok: false };
  if (!TRIGGER_IDS.includes(triggerId)) return { ok: false };
  if (!ACTIONS.includes(action)) return { ok: false };
  return { ok: true, value: { sessionId: sessionId.toLowerCase(), triggerId, action } };
}

/**
 * Validates a delete request: exactly { sessionId }.
 * @returns {{ ok: true, value: { sessionId: string } } | { ok: false }}
 */
export function validateDelete(body) {
  if (!isPlainObject(body) || !hasExactKeys(body, ["sessionId"]) || !isUuid(body.sessionId)) {
    return { ok: false };
  }
  return { ok: true, value: { sessionId: body.sessionId.toLowerCase() } };
}
