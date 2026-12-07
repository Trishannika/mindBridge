"use client";

// components/appStore.js
// Browser-only UI state shared by the sidebar and the chat page.
// Read it with useAppState() (useSyncExternalStore: no hydration mismatch).
//
// Storage:
// - Existing keys from lib/localStore.js are used as before:
//   KEYS.lang, KEYS.lowMoodCount, KEYS.nudgeHistory (KEYS.nudgeEvents is written by NudgeCard).
// - New UI keys (below) hold the list of chats, the open chat and the theme.
// - Session start lives in sessionStorage. It belongs to the browser tab session,
//   so "New chat", page changes and reloads do NOT reset it, and neither do the
//   low-mood count and nudge cooldown history (otherwise the break and support
//   triggers could be bypassed).

import { useSyncExternalStore } from "react";
import { KEYS, clearLocalData, loadJSON, saveJSON } from "../lib/localStore.js";
import { DEFAULT_STYLE, normalizeStyle } from "../lib/responseStyle.js";
import { togglePin } from "../lib/chatTools.js";
import { sanitize } from "../lib/sanitizer.js";
import { isOptedIn, setOptIn } from "../lib/telemetry.js";
import { EMPTY_SESSION, loadSession, saveSession } from "../lib/sessionState.js";

export const UI_KEYS = {
  chats: "mindbridge.chats",
  activeChat: "mindbridge.activeChat",
  theme: "mindbridge.theme",
  sessionStart: "mindbridge.sessionStart", // sessionStorage
  textSize: "mindbridge.textSize", // "small" | "medium" | "large"
  noticeSeen: "mindbridge.noticeSeen", // first-visit notice acknowledged
  pinnedChats: "mindbridge.pinnedChats", // chat ids, newest pin first
  feedback: "mindbridge.feedback", // { [messageId]: "up" | "down" }, local only
  responseStyle: "mindbridge.responseStyle", // { length, tone } presets
  learningSupport: "mindbridge.learningSupport", // G8 setting, default true
  // "mindbridge.session" (sessionStorage): G1/G2/G5 counters, lib/sessionState.js
};

export const TEXT_SCALE = { small: 0.9, medium: 1, large: 1.15 };

const SERVER_STATE = Object.freeze({
  hydrated: false,
  lang: "en",
  theme: "light",
  themePref: "system", // "light" | "dark" | "system"
  sidebarCollapsed: false, // desktop only, in memory (not stored)
  temporaryMode: false, // in memory: new chats are not saved to localStorage
  textSize: "medium",
  noticeSeen: true, // server render: no dialog until the browser state is read
  chats: [],
  pinnedChats: [],
  feedback: {},
  responseStyle: DEFAULT_STYLE,
  learningSupport: true,
  session: EMPTY_SESSION,
  activeChatId: null,
  lowMoodCount: 0,
  nudgeHistory: [],
  sessionStart: 0,
  debug: false,
  fakeHour: "",
  fakeSession: "",
  shareStats: false,
});

let state = null;
const listeners = new Set();

function newId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function readSessionStart() {
  try {
    const raw = window.sessionStorage.getItem(UI_KEYS.sessionStart);
    const n = Number(raw);
    if (raw !== null && Number.isFinite(n) && n > 0) return n;
    const start = Date.now();
    window.sessionStorage.setItem(UI_KEYS.sessionStart, String(start));
    return start;
  } catch {
    return Date.now();
  }
}

function sessionStore() {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function systemTheme() {
  try {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  } catch {
    return "light";
  }
}

function init() {
  let chats = loadJSON(UI_KEYS.chats, null);
  if (!Array.isArray(chats)) {
    // One-time import of a Phase 2 conversation (stored under KEYS.messages).
    const legacy = loadJSON(KEYS.messages, []);
    chats =
      Array.isArray(legacy) && legacy.length > 0
        ? [{ id: newId(), updatedAt: Date.now(), messages: legacy }]
        : [];
  }
  // A nudge still waiting for wording when the page closed: show it now.
  chats = chats.map((c) => ({
    ...c,
    messages: c.messages.map((m) =>
      m.nudge?.pending ? { ...m, nudge: { ...m.nudge, pending: false } } : m,
    ),
  }));
  const activeChatId = loadJSON(UI_KEYS.activeChat, null);
  const lang = loadJSON(KEYS.lang, "en");
  // Same key as before: "light" | "dark", or null/missing = follow the system.
  const storedTheme = loadJSON(UI_KEYS.theme, null);
  const themePref = storedTheme === "light" || storedTheme === "dark" ? storedTheme : "system";
  return {
    hydrated: true,
    lang: lang === "bn" ? "bn" : "en",
    theme: themePref === "system" ? systemTheme() : themePref,
    themePref,
    sidebarCollapsed: false,
    temporaryMode: false,
    textSize: TEXT_SCALE[loadJSON(UI_KEYS.textSize, "medium")] ? loadJSON(UI_KEYS.textSize, "medium") : "medium",
    noticeSeen: loadJSON(UI_KEYS.noticeSeen, false) === true,
    chats,
    pinnedChats: (() => {
      const pins = loadJSON(UI_KEYS.pinnedChats, []);
      return Array.isArray(pins) ? pins.filter((id) => typeof id === "string") : [];
    })(),
    feedback: (() => {
      const f = loadJSON(UI_KEYS.feedback, {});
      return f && typeof f === "object" && !Array.isArray(f) ? f : {};
    })(),
    responseStyle: normalizeStyle(loadJSON(UI_KEYS.responseStyle, DEFAULT_STYLE)),
    learningSupport: loadJSON(UI_KEYS.learningSupport, true) !== false,
    // Browser-session counters: a new tab / session starts at zero.
    session: loadSession(sessionStore()),
    activeChatId: chats.some((c) => c.id === activeChatId) ? activeChatId : null,
    lowMoodCount: loadJSON(KEYS.lowMoodCount, 0),
    nudgeHistory: loadJSON(KEYS.nudgeHistory, []),
    sessionStart: readSessionStart(),
    debug: new URLSearchParams(window.location.search).get("debug") === "1",
    fakeHour: "",
    fakeSession: "",
    shareStats: isOptedIn(), // opt-in anonymous statistics, OFF by default
  };
}

const PERSIST = {
  lang: KEYS.lang,
  lowMoodCount: KEYS.lowMoodCount,
  nudgeHistory: KEYS.nudgeHistory,
  chats: UI_KEYS.chats,
  activeChatId: UI_KEYS.activeChat,
  textSize: UI_KEYS.textSize,
  noticeSeen: UI_KEYS.noticeSeen,
  pinnedChats: UI_KEYS.pinnedChats,
  feedback: UI_KEYS.feedback,
  responseStyle: UI_KEYS.responseStyle,
  learningSupport: UI_KEYS.learningSupport,
  // theme is saved by setThemePref (null = system), not here.
};

// Temporary chats live in memory only: they are never written to localStorage.
const SAVE_FILTER = {
  chats: (chats) => chats.filter((c) => !c.temporary),
};

export function getState() {
  if (state === null) state = init();
  return state;
}

function setState(patch) {
  state = { ...getState(), ...patch };
  for (const key of Object.keys(patch)) {
    if (PERSIST[key]) saveJSON(PERSIST[key], SAVE_FILTER[key] ? SAVE_FILTER[key](patch[key]) : patch[key]);
  }
  listeners.forEach((l) => l());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useAppState() {
  return useSyncExternalStore(subscribe, getState, () => SERVER_STATE);
}

// ---- selectors ----

export function chatTitle(chat, fallback) {
  if (typeof chat.title === "string" && chat.title.trim() !== "") return sanitize(chat.title.trim());
  const first = chat.messages.find((m) => m.role === "user");
  if (!first) return fallback;
  const text = sanitize(first.text).replace(/\s+/g, " ").trim();
  return text.length > 42 ? `${text.slice(0, 42)}…` : text;
}

export function activeMessages(s) {
  return s.chats.find((c) => c.id === s.activeChatId)?.messages ?? [];
}

// ---- actions ----

export const actions = {
  setLang: (lang) => setState({ lang }),
  /** pref: "light" | "dark" | "system" (stored as null, as before). */
  setThemePref: (pref) => {
    const themePref = pref === "light" || pref === "dark" ? pref : "system";
    saveJSON(UI_KEYS.theme, themePref === "system" ? null : themePref);
    setState({ themePref, theme: themePref === "system" ? systemTheme() : themePref });
  },
  /** Called when the OS theme changes while the preference is "system". */
  syncSystemTheme: () => {
    if (getState().themePref === "system") setState({ theme: systemTheme() });
  },
  toggleSidebarCollapsed: () => setState({ sidebarCollapsed: !getState().sidebarCollapsed }),
  setShareStats: (on) => {
    setOptIn(on);
    setState({ shareStats: isOptedIn() });
  },
  setDebugField: (field, value) => setState({ [field]: value }),
  setCounters: (lowMoodCount, nudgeHistory) => setState({ lowMoodCount, nudgeHistory }),
  /** Browser-session counters (G1, G2, G5). Kept in sessionStorage, never logged. */
  setSession: (session) => {
    saveSession(sessionStore(), session);
    setState({ session });
  },
  setLearningSupport: (on) => setState({ learningSupport: Boolean(on) }),

  /**
   * Privacy page "Delete everything": clears all local data except language
   * and theme (plus any key in `alsoKeep`), then reloads the state
   * (new session start, sharing OFF).
   */
  forgetEverything: (alsoKeep = []) => {
    clearLocalData([KEYS.lang, UI_KEYS.theme, UI_KEYS.textSize, ...alsoKeep]);
    state = init();
    listeners.forEach((l) => l());
  },

  /** Starts a new conversation. Session timer and counters are NOT reset. */
  newChat: () => setState({ activeChatId: null }),
  /** Opening a saved chat leaves temporary mode. */
  selectChat: (id) => setState({ activeChatId: id, temporaryMode: false }),
  /**
   * Temporary chat on/off. Starts a fresh conversation either way. Rules,
   * session timer and counters are NOT affected.
   */
  setTemporaryMode: (on) => {
    const s = getState();
    setState({
      temporaryMode: Boolean(on),
      activeChatId: null,
      // Leaving temporary mode drops temporary chats from memory too.
      chats: on ? s.chats : s.chats.filter((c) => !c.temporary),
    });
  },
  renameChat: (id, title) => {
    const clean = String(title ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
    setState({
      chats: getState().chats.map((c) => (c.id === id ? { ...c, title: clean || undefined } : c)),
    });
  },
  clearChats: () => setState({ chats: [], activeChatId: null, pinnedChats: [], feedback: {} }),
  togglePin: (id) => setState({ pinnedChats: togglePin(getState().pinnedChats, id) }),
  /** Thumbs up / down on a bot reply. Same value again removes it. Local only. */
  setFeedback: (messageId, value) => {
    const next = { ...getState().feedback };
    if (next[messageId] === value) delete next[messageId];
    else next[messageId] = value;
    setState({ feedback: next });
    return next[messageId] ?? null;
  },
  setResponseStyle: (patch) => setState({ responseStyle: normalizeStyle({ ...getState().responseStyle, ...patch }) }),
  setTextSize: (size) => setState({ textSize: TEXT_SCALE[size] ? size : "medium" }),
  acknowledgeNotice: () => setState({ noticeSeen: true }),
  deleteChat: (id) => {
    const s = getState();
    const gone = new Set(s.chats.find((c) => c.id === id)?.messages.map((m) => m.id) ?? []);
    setState({
      chats: s.chats.filter((c) => c.id !== id),
      activeChatId: s.activeChatId === id ? null : s.activeChatId,
      pinnedChats: s.pinnedChats.filter((p) => p !== id),
      feedback: Object.fromEntries(Object.entries(s.feedback).filter(([mid]) => !gone.has(mid))),
    });
  },

  /**
   * Applies updater(messages) to a chat. If chatId is null, a new chat is
   * created and opened. Returns the chat id.
   */
  updateMessages: (chatId, updater, { moveToTop = true } = {}) => {
    const s = getState();
    const existing = chatId ? s.chats.find((c) => c.id === chatId) : null;
    if (!existing) {
      const chat = {
        id: chatId ?? newId(),
        updatedAt: Date.now(),
        messages: updater([]),
        ...(s.temporaryMode ? { temporary: true } : {}),
      };
      setState({ chats: [chat, ...s.chats], activeChatId: chat.id });
      return chat.id;
    }
    if (!moveToTop) {
      setState({
        chats: s.chats.map((c) =>
          c.id === chatId ? { ...c, messages: updater(c.messages) } : c,
        ),
      });
      return chatId;
    }
    const updated = { ...existing, updatedAt: Date.now(), messages: updater(existing.messages) };
    setState({ chats: [updated, ...s.chats.filter((c) => c.id !== chatId)] });
    return chatId;
  },
};
