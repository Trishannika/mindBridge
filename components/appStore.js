"use client";

// components/appStore.js
// Browser-only UI state shared by the sidebar and the chat page.
// Read it with useAppState() (useSyncExternalStore: no hydration mismatch).
//
// Storage:
// - Existing keys from lib/localStore.js are used as before:
//   KEYS.lang, KEYS.lowMoodCount, KEYS.nudgeHistory (KEYS.nudgeEvents is written by NudgeCard).
// - New UI keys (below) hold the open chat and the theme.
// - Chats live under a key per session (lib/chatKeys.js): mb_chats_user_<hash>
//   for an account, mb_chats_demo_<personaId> for a demo persona. They are
//   loaded by actions.setAccount() after /api/auth/me answers.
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
import { chatsKeyFor, isChatsKey, migrateLegacyDemoKey } from "../lib/chatKeys.js";
import { DEMO_SEED_VERSION, firstSeedChatId, mergeSeeds, needsReseed, seedVersionKey } from "../lib/personaDemos.js";
import { DEFAULT_NUDGE_PREFS, NUDGE_PREFS_KEY, normalizeNudgePrefs } from "../lib/nudgePrefs.js";

export const UI_KEYS = {
  chats: "mindbridge.chats", // legacy (before accounts); only removed by "Clear chats on this device"
  activeChat: "mindbridge.activeChat",
  theme: "mindbridge.theme",
  sessionStart: "mindbridge.sessionStart", // sessionStorage
  textSize: "mindbridge.textSize", // "small" | "medium" | "large"
  noticeSeen: "mindbridge.noticeSeen", // first-visit notice acknowledged
  pinnedChats: "mindbridge.pinnedChats", // chat ids, newest pin first
  feedback: "mindbridge.feedback", // { [messageId]: "up" | "down" }, local only
  responseStyle: "mindbridge.responseStyle", // { length, tone } presets
  learningSupport: "mindbridge.learningSupport", // G8 setting, default true
  langPref: "mindbridge.langPref", // "auto" (language from the browser) | "manual" (KEYS.lang)
  nudgePrefs: NUDGE_PREFS_KEY, // Settings > Nudges (lib/nudgePrefs.js), all on by default
  // "mindbridge.session" (sessionStorage): G1/G2/G5 counters, lib/sessionState.js
};

export const TEXT_SCALE = { small: 0.9, medium: 1, large: 1.15 };

const SERVER_STATE = Object.freeze({
  hydrated: false,
  lang: "en",
  langPref: "manual", // "auto" | "manual"
  theme: "light",
  themePref: "system", // "light" | "dark" | "system"
  sidebarCollapsed: false, // desktop only, in memory (not stored)
  temporaryMode: false, // in memory: new chats are not saved to localStorage
  textSize: "medium",
  noticeSeen: true, // server render: no dialog until the browser state is read
  account: undefined, // undefined = not known yet, null = no session, else /api/auth/me user
  chatsKey: null,
  guidePanel: null, // persona demo "Guidelines in this demo" panel: null | { focus: "G9" | null }
  chats: [],
  pinnedChats: [],
  feedback: {},
  responseStyle: DEFAULT_STYLE,
  learningSupport: true,
  nudgePrefs: DEFAULT_NUDGE_PREFS,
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

/** "Auto-detect" language: Bangla when the browser prefers it, else English. */
function browserLang() {
  try {
    const list = window.navigator.languages?.length ? window.navigator.languages : [window.navigator.language];
    return list.some((l) => /^bn(-|$)/i.test(String(l ?? ""))) ? "bn" : "en";
  } catch {
    return "en";
  }
}

function systemTheme() {
  try {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  } catch {
    return "light";
  }
}

/**
 * Chats saved under `key`. A demo persona gets its seeded, read-only
 * conversations (lib/personaDemos.js), re-seeded when the stored seed version
 * is older than DEMO_SEED_VERSION. The persona's own new chats are kept.
 */
function loadChats(key, account) {
  if (!key) return [];
  // Chats saved under a persona's old id (before the rename) move over once.
  if (account?.kind === "demo") {
    try {
      migrateLegacyDemoKey(window.localStorage, account.personaId);
    } catch {
      // storage blocked
    }
  }
  let chats = loadJSON(key, null);
  if (account?.kind === "demo" && needsReseed(chats, loadJSON(seedVersionKey(key), 0))) {
    chats = mergeSeeds(chats, account.personaId);
    saveJSON(key, chats);
    saveJSON(seedVersionKey(key), DEMO_SEED_VERSION);
  }
  if (!Array.isArray(chats)) chats = [];
  // A nudge still waiting for wording when the page closed: show it now.
  return chats
    .filter((c) => c && Array.isArray(c.messages))
    .map((c) => ({
      ...c,
      messages: c.messages.map((m) => (m.nudge?.pending ? { ...m, nudge: { ...m.nudge, pending: false } } : m)),
    }));
}

function init() {
  // Chats are loaded per account by actions.setAccount (after /api/auth/me).
  const chats = [];
  const langPref = loadJSON(UI_KEYS.langPref, "manual") === "auto" ? "auto" : "manual";
  const lang = langPref === "auto" ? browserLang() : loadJSON(KEYS.lang, "en");
  // Same key as before: "light" | "dark", or null/missing = follow the system.
  const storedTheme = loadJSON(UI_KEYS.theme, null);
  const themePref = storedTheme === "light" || storedTheme === "dark" ? storedTheme : "system";
  return {
    hydrated: true,
    lang: lang === "bn" ? "bn" : "en",
    langPref,
    theme: themePref === "system" ? systemTheme() : themePref,
    themePref,
    sidebarCollapsed: false,
    temporaryMode: false,
    textSize: TEXT_SCALE[loadJSON(UI_KEYS.textSize, "medium")] ? loadJSON(UI_KEYS.textSize, "medium") : "medium",
    noticeSeen: loadJSON(UI_KEYS.noticeSeen, false) === true,
    account: undefined,
    chatsKey: null,
    guidePanel: null,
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
    nudgePrefs: normalizeNudgePrefs(loadJSON(UI_KEYS.nudgePrefs, null)),
    // Browser-session counters: a new tab / session starts at zero.
    session: loadSession(sessionStore()),
    activeChatId: null,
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
  // chats: saved under state.chatsKey (per account), see setState.
  activeChatId: UI_KEYS.activeChat,
  textSize: UI_KEYS.textSize,
  noticeSeen: UI_KEYS.noticeSeen,
  pinnedChats: UI_KEYS.pinnedChats,
  feedback: UI_KEYS.feedback,
  responseStyle: UI_KEYS.responseStyle,
  learningSupport: UI_KEYS.learningSupport,
  langPref: UI_KEYS.langPref,
  nudgePrefs: UI_KEYS.nudgePrefs,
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
    if (key === "chats") {
      if (state.chatsKey) saveJSON(state.chatsKey, SAVE_FILTER.chats(patch.chats));
      continue;
    }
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
  // Seeded persona demo conversations carry a title in both languages.
  if (chat.titles) return chat.titles[getState().lang] ?? chat.title;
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
  /** A chosen language (also from the login page) turns "Auto-detect" off. */
  setLang: (lang) => setState({ lang: lang === "bn" ? "bn" : "en", langPref: "manual" }),
  /** Settings > Language: "auto" | "bn" | "en". The resolved language is stored in KEYS.lang as before. */
  setLangPref: (pref) => {
    if (pref === "auto") setState({ langPref: "auto", lang: browserLang() });
    else actions.setLang(pref);
  },
  /** Settings > Nudges: name is breakReminders | tryItFirst | privacyWarnings. */
  setNudgePref: (name, on) =>
    setState({ nudgePrefs: normalizeNudgePrefs({ ...getState().nudgePrefs, [name]: Boolean(on) }) }),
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
    const account = getState().account;
    clearLocalData([KEYS.lang, UI_KEYS.langPref, UI_KEYS.theme, UI_KEYS.textSize, ...alsoKeep]);
    state = init();
    listeners.forEach((l) => l());
    if (account !== undefined) actions.setAccount(account);
  },

  /**
   * The signed-in session from /api/auth/me (or null). Switches to that
   * session's own chat list; other accounts' chats are never loaded.
   */
  setAccount: (account, { openFirstSeed = false } = {}) => {
    const s = getState();
    const chatsKey = chatsKeyFor(account);
    const chats = loadChats(chatsKey, account);
    const stored = loadJSON(UI_KEYS.activeChat, null);
    const first = account?.kind === "demo" ? firstSeedChatId(account.personaId) : null;
    let activeChatId = chats.some((c) => c.id === stored) ? stored : null;
    // Persona login: open the first seeded conversation at once (no API call).
    if (first && chats.some((c) => c.id === first) && (openFirstSeed || activeChatId === null)) activeChatId = first;
    state = { ...s, account: account ?? null, chatsKey, guidePanel: null };
    setState({ chats, activeChatId, temporaryMode: false });
  },

  /** Settings "Reset demo chats" (persona sessions): restores the seeded conversations. */
  resetDemoChats: () => {
    const s = getState();
    if (s.account?.kind !== "demo" || !s.chatsKey) return;
    const chats = mergeSeeds(s.chats, s.account.personaId);
    saveJSON(seedVersionKey(s.chatsKey), DEMO_SEED_VERSION);
    setState({ chats, activeChatId: firstSeedChatId(s.account.personaId), temporaryMode: false });
  },

  /** "Guidelines in this demo" side panel (persona sessions). focus: "G9" or null. */
  openGuides: (focus = null) => setState({ guidePanel: { focus } }),
  closeGuides: () => setState({ guidePanel: null }),

  /** Settings "Clear chats on this device": every account's and persona's chats in this browser. */
  clearDeviceChats: () => {
    try {
      const keys = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (isChatsKey(key) || key === UI_KEYS.chats || key === KEYS.messages) keys.push(key);
      }
      keys.forEach((key) => window.localStorage.removeItem(key));
    } catch {
      // storage blocked
    }
    const s = getState();
    state = { ...s, chats: [], activeChatId: null };
    setState({ chats: [], activeChatId: null, pinnedChats: [], feedback: {} });
    // A persona session gets its seeded demo conversations back at once.
    if (s.account?.kind === "demo") actions.resetDemoChats();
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
