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
import { KEYS, loadJSON, saveJSON } from "../lib/localStore.js";
import { sanitize } from "../lib/sanitizer.js";
import { isOptedIn, setOptIn } from "../lib/telemetry.js";

export const UI_KEYS = {
  chats: "mindbridge.chats",
  activeChat: "mindbridge.activeChat",
  theme: "mindbridge.theme",
  sessionStart: "mindbridge.sessionStart", // sessionStorage
};

const SERVER_STATE = Object.freeze({
  hydrated: false,
  lang: "en",
  theme: "light",
  chats: [],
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
  return {
    hydrated: true,
    lang: lang === "bn" ? "bn" : "en",
    theme: loadJSON(UI_KEYS.theme, null) ?? systemTheme(),
    chats,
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
  theme: UI_KEYS.theme,
};

export function getState() {
  if (state === null) state = init();
  return state;
}

function setState(patch) {
  state = { ...getState(), ...patch };
  for (const key of Object.keys(patch)) {
    if (PERSIST[key]) saveJSON(PERSIST[key], patch[key]);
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
  setTheme: (theme) => setState({ theme }),
  setShareStats: (on) => {
    setOptIn(on);
    setState({ shareStats: isOptedIn() });
  },
  setDebugField: (field, value) => setState({ [field]: value }),
  setCounters: (lowMoodCount, nudgeHistory) => setState({ lowMoodCount, nudgeHistory }),

  /** Starts a new conversation. Session timer and counters are NOT reset. */
  newChat: () => setState({ activeChatId: null }),
  selectChat: (id) => setState({ activeChatId: id }),
  deleteChat: (id) => {
    const s = getState();
    setState({
      chats: s.chats.filter((c) => c.id !== id),
      activeChatId: s.activeChatId === id ? null : s.activeChatId,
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
      const chat = { id: chatId ?? newId(), updatedAt: Date.now(), messages: updater([]) };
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
