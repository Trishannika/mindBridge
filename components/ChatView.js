"use client";

// components/ChatView.js
// Chat page. Send logic is unchanged from Phase 2: rules run here in the
// browser, at most one nudge per reply, the nudge card renders below the
// bot reply, and only recent, sanitized, non-blocked messages go to getReply.
// State lives in components/appStore.js (localStorage + sessionStorage).

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Composer from "./Composer.js";
import Logo from "./Logo.js";
import { BotMessage, TypingIndicator, UserMessage } from "./Message.js";
import { UI } from "./uiText.js";
import { actions, activeMessages, getState, useAppState } from "./appStore.js";
import { blockedReply, fallbackReply, getNudgeWording, getReply } from "../lib/chatProvider.js";
import { sanitize } from "../lib/sanitizer.js";
import { ArrowDown, ArrowRight, CirclePlay } from "lucide-react";
import { recordShown } from "../lib/rules.js";
import { planTurn } from "../lib/chatTurn.js";

// Phase 3: at most this many recent, sanitized messages go to the provider.
const PROVIDER_WINDOW = 10;

// Public demo mode (NEXT_PUBLIC_DEMO_ONLY, not a secret): the chat input is
// disabled and visitors are sent to the persona demo (/demo). The server enforces the
// same rule with DEMO_ONLY (Gemini is never called).
const DEMO_ONLY = process.env.NEXT_PUBLIC_DEMO_ONLY === "true";

function scrollBehavior() {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  } catch {
    return "auto";
  }
}

function newId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Runs the rules, stores the user message, asks the provider, stores the reply
 * (with at most one nudge) and updates the session counters.
 * Kept outside the component: it runs only from event handlers.
 */
async function sendMessage(text, setPendingChatId) {
  const st = getState(); // fresh values, not a stale render
  const at = Date.now();
  // Rules run on every message (lib/chatTurn.js -> lib/rules.js). Gemini never decides.
  const { nudge, blockGemini, nextLowMoodCount } = planTurn({
    text,
    now: at,
    sessionStart: st.sessionStart,
    lowMoodCount: st.lowMoodCount,
    nudgeHistory: st.nudgeHistory,
    fakeHour: st.fakeHour,
    fakeSession: st.fakeSession,
  });

  const userMsg = {
    id: newId(),
    role: "user",
    text,
    blockGemini,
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
      reply = fallbackReply(lang);
    }
    // getReply returns the friendly fallback line when Gemini did not answer.
    fallback = reply === fallbackReply(lang);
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
  // After the support nudge is shown, the low-mood count starts again (planTurn).
  actions.setCounters(nextLowMoodCount, history);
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
  const [atBottom, setAtBottom] = useState(true);
  const scrollRef = useRef(null);
  const endRef = useRef(null);

  const typing = pendingChatId !== null && pendingChatId === s.activeChatId;

  const lastNudgePending = messages.at(-1)?.nudge?.pending === true;

  // Auto-scroll to the newest message (instant when reduced motion is on).
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: scrollBehavior() });
  }, [messages.length, typing, s.activeChatId, lastNudgePending]);

  function handleScroll() {
    const el = scrollRef.current;
    if (!el) return;
    setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 80);
  }

  function scrollToBottom() {
    endRef.current?.scrollIntoView({ block: "end", behavior: scrollBehavior() });
  }

  async function handleSend(text) {
    if (DEMO_ONLY || pendingChatId !== null) return;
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
    <main className="relative flex min-h-0 flex-1 flex-col">
      <div ref={scrollRef} onScroll={handleScroll} className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[720px] px-4 sm:px-6">
          {empty ? (
            <section className="relative flex min-h-[60vh] flex-col items-center justify-center gap-6 py-10 text-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-[70%] rounded-full opacity-[0.14] blur-3xl dark:opacity-20"
                style={{ background: "radial-gradient(circle, #4f46e5 0%, #0ea5a4 55%, transparent 75%)" }}
              />
              <Logo className="relative h-11 w-11" />
              <div className="relative">
                <h1 className="text-accent-gradient text-hero font-semibold tracking-tight">{t.greeting}</h1>
                <p className="mt-2 text-item text-muted">{t.greetingSub}</p>
              </div>
              <ul className="relative grid w-full gap-2.5 sm:grid-cols-2">
                {t.examples.map((example) => (
                  <li key={example}>
                    <button
                      type="button"
                      onClick={() => handleSend(example)}
                      disabled={DEMO_ONLY}
                      className="h-full w-full rounded-card border border-line bg-surface px-3.5 py-3 text-left text-item leading-snug text-fg shadow-sm transition-colors hover:border-accent/50 hover:bg-hover disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {example}
                    </button>
                  </li>
                ))}
              </ul>
              {/* Link to the separate persona demo. Persona text never enters this chat. */}
              <Link
                href="/demo"
                className="relative flex w-full items-center gap-3 rounded-card border border-dashed border-line px-3.5 py-3 text-left text-item hover:border-accent/50 hover:bg-hover"
              >
                <CirclePlay className="h-5 w-5 shrink-0 text-accent" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{t.personaCardTitle}</span>
                  <span className="block text-caption text-muted">{t.personaCardText}</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted" aria-hidden />
              </Link>
            </section>
          ) : (
            <>
              <h1 className="sr-only">{t.appName}</h1>
              <ul className="flex flex-col gap-6 py-6" aria-live="polite">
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

      <div className="relative mx-auto w-full max-w-[720px] px-4 pb-3 sm:px-6">
        {/* Soft fade above the input. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-6 h-6 bg-gradient-to-t from-app to-transparent" />
        {!atBottom && !empty && (
          <button
            type="button"
            onClick={scrollToBottom}
            aria-label={t.scrollToBottom}
            className="absolute -top-12 left-1/2 inline-flex h-8 w-8 -translate-x-1/2 items-center justify-center rounded-full border border-line bg-surface text-muted shadow-md hover:text-fg"
          >
            <ArrowDown className="h-4 w-4" aria-hidden />
          </button>
        )}
        {DEMO_ONLY ? (
          <div className="flex flex-col items-center gap-3 rounded-bubble border border-line bg-surface p-3 text-center shadow-sm sm:flex-row sm:justify-between sm:pl-4 sm:text-left">
            <p className="text-item text-fg">{t.demoOnlyNote}</p>
            <Link
              href="/demo"
              className="inline-flex h-8 shrink-0 items-center rounded-control bg-[#4f46e5] px-3 text-item font-medium text-white hover:bg-[#4338ca]"
            >
              {t.demoOnlyButton}
            </Link>
          </div>
        ) : (
          <Composer onSend={handleSend} disabled={pendingChatId !== null} t={t} />
        )}
        <p className="mt-2 text-center text-caption text-muted">{t.note}</p>
      </div>
    </main>
  );
}
