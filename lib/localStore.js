// lib/localStore.js
// Small localStorage helpers. Browser only. Nothing here touches the network.

export const KEYS = {
  messages: "mindbridge.messages",
  lowMoodCount: "mindbridge.lowMoodCount",
  nudgeHistory: "mindbridge.nudgeHistory",
  nudgeEvents: "mindbridge.nudgeEvents",
  lang: "mindbridge.lang",
};

export function loadJSON(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function saveJSON(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked: the demo keeps working without saving.
  }
}

/**
 * Removes everything this app keeps in the browser (all "mindbridge." keys and
 * the per-account chat keys "mb_chats_*" in localStorage and sessionStorage):
 * chats, counters, nudge history and events,
 * flags (statistics opt-in) and the anonymous session id.
 * Display preferences in `keep` (language, theme) stay.
 */
export function clearLocalData(keep = []) {
  for (const storage of [window.localStorage, window.sessionStorage]) {
    try {
      const keys = [];
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        if ((key?.startsWith("mindbridge.") || key?.startsWith("mb_chats_")) && !keep.includes(key)) keys.push(key);
      }
      keys.forEach((key) => storage.removeItem(key));
    } catch {
      // storage blocked: nothing to clear
    }
  }
}

/** Appends one anonymous choice event: { trigger, choice, time }. */
export function logNudgeEvent(trigger, choice) {
  const events = loadJSON(KEYS.nudgeEvents, []);
  saveJSON(KEYS.nudgeEvents, [
    ...events,
    { trigger, choice, time: new Date().toISOString() },
  ]);
}
