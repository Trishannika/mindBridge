"use client";

// components/ChatView.js
// Chat page. Send logic is unchanged from Phase 2: rules run here in the
// browser, at most one nudge per reply, the nudge card renders below the
// bot reply, and only recent, sanitized, non-blocked messages go to getReply.
// State lives in components/appStore.js (localStorage + sessionStorage).

import { useEffect, useRef, useState } from "react";
import Composer from "./Composer.js";
import Logo from "./Logo.js";
import { BotMessage, TypingIndicator, UserMessage } from "./Message.js";
import { UI } from "./uiText.js";
import { actions, activeMessages, getState, useAppState } from "./appStore.js";
import { blockedReply, demoReply, getNudgeWording, getReply } from "../lib/chatProvider.js";
import { sanitize } from "../lib/sanitizer.js";
import { isLowMoodMessage } from "../lib/triggers.js";
import { evaluate, recordShown } from "../lib/rules.js";

// Phase 3: at most this many recent, sanitized messages go to the provider.
const PROVIDER_WINDOW = 10;

function newId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function parseOptionalNumber(value) {
  if (value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/**
 * Runs the rules, stores the user message, asks the provider, stores the reply
 * (with at most one nudge) and updates the session counters.
 * Kept outside the component: it runs only from event handlers.
 */
async function sendMessage(text, setPendingChatId) {
  const st = getState(); // fresh values, not a stale render
  const at = Date.now();
  const count = st.lowMoodCount + (isLowMoodMessage(text) ? 1 : 0);
  const ctx = {
    message: text,
    hour: parseOptionalNumber(st.fakeHour) ?? new Date(at).getHours(),
    sessionMinutes:
      parseOptionalNumber(st.fakeSession) ?? Math.floor((at - st.sessionStart) / 60000),
    lowMoodCount: count,
    now: at,
  };
  const nudge = evaluate(ctx, st.nudgeHistory);

  const userMsg = {
    id: newId(),
    role: "user",
    text,
    blockGemini: nudge?.blockGemini === true,
  };
  let withUser = [];
  const chatId = actions.updateMessages(st.activeChatId, (list) => {
    withUser = [...list, userMsg];
    return withUser;
  });
  setPendingChatId(chatId);

  // Only recent, sanitized, non-blocked messages may go to the provider.
  const forProvider = withUser
    .filter((m) => !m.blockGemini)
    .slice(-PROVIDER_WINDOW)
    .map((m) => ({ role: m.role, text: sanitize(m.text) }));

  // Messages the rules block (serious phrases) never leave the browser.
  const lang = st.lang;
  let reply;
  let fallback = false;
  if (userMsg.blockGemini) {
    reply = blockedReply(lang);
  } else {
    try {
      reply = await getReply(forProvider, lang);
    } catch {
      reply = demoReply(lang);
    }
    // getReply returns the fixed demo reply when Gemini did not answer.
    fallback = reply === demoReply(lang);
  }

  // The nudge waits (max 3 s) for optional wording from /api/nudge, then shows.
  const botMsg = {
    id: newId(),
    role: "bot",
    text: reply,
    ...(fallback ? { fallback: true } : {}),
    nudge: nudge ? { id: nudge.id, choice: null, pending: true } : null,
  };
  actions.updateMessages(chatId, (list) => [...list, botMsg]);

  const latest = getState();
  const history = nudge ? recordShown(latest.nudgeHistory, nudge.id, at) : latest.nudgeHistory;
  // After the support nudge is shown, the low-mood count starts again.
  actions.setCounters(nudge?.id === "support" ? 0 : count, history);
  setPendingChatId(null);

  if (nudge) {
    const wording = await getNudgeWording(nudge.id, lang);
    actions.updateMessages(
      chatId,
      (list) =>
        list.map((m) =>
          m.id === botMsg.id && m.nudge
            ? {
                ...m,
                nudge: {
                  ...m.nudge,
                  pending: false,
                  ...(wording ? { wording: { lang, text: wording } } : {}),
                },
              }
            : m,
        ),
      { moveToTop: false },
    );
  }
}

export default function ChatView() {
  const s = useAppState();
  const t = UI[s.lang];
  const messages = activeMessages(s);
  const [pendingChatId, setPendingChatId] = useState(null);
  const endRef = useRef(null);

  const typing = pendingChatId !== null && pendingChatId === s.activeChatId;

  const lastNudgePending = messages.at(-1)?.nudge?.pending === true;

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages.length, typing, s.activeChatId, lastNudgePending]);

  async function handleSend(text) {
    if (pendingChatId !== null) return;
    await sendMessage(text, setPendingChatId);
  }

  function handleChoice(messageId, choice) {
    actions.updateMessages(
      s.activeChatId,
      (list) =>
        list.map((m) =>
          m.id === messageId && m.nudge ? { ...m, nudge: { ...m.nudge, choice } } : m,
        ),
      { moveToTop: false },
    );
  }

  if (!s.hydrated) {
    return <main className="flex-1" aria-busy="true" />;
  }

  const empty = messages.length === 0 && !typing;

  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-3xl px-4 sm:px-6">
          {empty ? (
            <section className="flex min-h-[55vh] flex-col items-center justify-center gap-6 py-10 text-center">
              <Logo className="h-12 w-12" />
              <div>
                <h1 className="text-2xl font-semibold sm:text-3xl">{t.greeting}</h1>
                <p className="mt-2 text-zinc-600 dark:text-zinc-400">{t.greetingSub}</p>
              </div>
              <ul className="grid w-full gap-3 sm:grid-cols-3">
                {t.examples.map((example) => (
                  <li key={example}>
                    <button
                      type="button"
                      onClick={() => handleSend(example)}
                      className="h-full w-full rounded-2xl border border-zinc-200 bg-white p-4 text-left text-sm leading-relaxed text-zinc-800 shadow-sm transition-colors hover:border-teal-400 hover:bg-teal-50/60 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-teal-600 dark:hover:bg-teal-950/40"
                    >
                      {example}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : (
            <>
              <h1 className="sr-only">{t.appName}</h1>
              <ul className="flex flex-col gap-8 py-8" aria-live="polite">
                {messages.map((m) =>
                  m.role === "user" ? (
                    <UserMessage key={m.id} message={m} t={t} />
                  ) : (
                    <BotMessage
                      key={m.id}
                      message={m}
                      lang={s.lang}
                      t={t}
                      onChoice={(choice) => handleChoice(m.id, choice)}
                    />
                  ),
                )}
                {typing && <TypingIndicator t={t} />}
              </ul>
            </>
          )}
          <div ref={endRef} />
        </div>
      </div>

      <div className="mx-auto w-full max-w-3xl px-4 pb-4 pt-2 sm:px-6">
        <Composer onSend={handleSend} disabled={pendingChatId !== null} t={t} />
        <p className="mt-2 text-center text-xs text-zinc-600 dark:text-zinc-400">{t.note}</p>
      </div>
    </main>
  );
}
