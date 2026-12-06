// lib/telemetry.js
// BROWSER ONLY. Opt-in anonymous nudge statistics.
// Sharing is OFF by default. When on, only { sessionId, triggerId, action } is
// sent to /api/nudge-log. Never chat text. Every function swallows errors so
// telemetry can never break the UI.

export const TELEMETRY_KEYS = {
  sessionId: "mindbridge.telemetrySessionId",
  optIn: "mindbridge.telemetryOptIn",
  shown: "mindbridge.telemetryShown", // message ids already counted as "shown" (local only)
};

function newUuid() {
  return crypto.randomUUID();
}

/** Random anonymous id, created once and kept in localStorage. */
export function getSessionId() {
  try {
    let id = window.localStorage.getItem(TELEMETRY_KEYS.sessionId);
    if (!id) {
      id = newUuid();
      window.localStorage.setItem(TELEMETRY_KEYS.sessionId, id);
    }
    return id;
  } catch {
    return null;
  }
}

export function isOptedIn() {
  try {
    return window.localStorage.getItem(TELEMETRY_KEYS.optIn) === "true";
  } catch {
    return false;
  }
}

export function setOptIn(value) {
  try {
    window.localStorage.setItem(TELEMETRY_KEYS.optIn, value ? "true" : "false");
  } catch {
    // storage blocked: stays off
  }
}

/** Fire-and-forget. Does nothing unless the user opted in. */
export function logNudgeEvent(triggerId, action) {
  try {
    if (!isOptedIn()) return;
    const sessionId = getSessionId();
    if (!sessionId) return;
    fetch("/api/nudge-log", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId, triggerId, action }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // never break the UI
  }
}

/**
 * Logs "shown" once per nudge (key = the bot message id), so reloading the page
 * or switching chats does not count the same card again. The key is marked even
 * when sharing is off, so old cards are not counted after a later opt-in.
 * The key stays in localStorage only; it is never sent.
 */
export function logNudgeShownOnce(key, triggerId) {
  try {
    if (!key) return;
    const seen = JSON.parse(window.localStorage.getItem(TELEMETRY_KEYS.shown) ?? "[]");
    const list = Array.isArray(seen) ? seen : [];
    if (list.includes(key)) return;
    window.localStorage.setItem(TELEMETRY_KEYS.shown, JSON.stringify([...list, key].slice(-500)));
    logNudgeEvent(triggerId, "shown");
  } catch {
    // never break the UI
  }
}

/**
 * Deletes this browser's shared events on the server, then starts a new
 * anonymous id. Returns the number deleted, or null on failure.
 */
export async function deleteMyEvents() {
  try {
    const sessionId = getSessionId();
    if (!sessionId) return null;
    const res = await fetch("/api/nudge-log", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId }),
    });
    if (!res.ok) return null;
    const { deleted } = await res.json();
    window.localStorage.setItem(TELEMETRY_KEYS.sessionId, newUuid());
    return typeof deleted === "number" ? deleted : 0;
  } catch {
    return null;
  }
}
