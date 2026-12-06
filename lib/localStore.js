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

/** Appends one anonymous choice event: { trigger, choice, time }. */
export function logNudgeEvent(trigger, choice) {
  const events = loadJSON(KEYS.nudgeEvents, []);
  saveJSON(KEYS.nudgeEvents, [
    ...events,
    { trigger, choice, time: new Date().toISOString() },
  ]);
}
