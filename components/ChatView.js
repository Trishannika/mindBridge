"use client";

// components/ChatView.js
// Chat page. Send logic is unchanged from Phase 2: rules run here in the
// browser, at most one nudge per reply, the nudge card renders below the
// bot reply, and only recent, sanitized, non-blocked messages go to getReply.
// State lives in components/appStore.js (localStorage + sessionStorage).

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Composer from "./Composer.js";
import { BotMessage, TypingIndicator, UserMessage } from "./Message.js";
import { UI } from "./uiText.js";
import { actions, activeMessages, getState, useAppState } from "./appStore.js";
import {
  blockedReply,
  fallbackReply,
  getNudgeWording,
  getReply,
  imageErrorReply,
  scriptedReplyText,
} from "../lib/chatProvider.js";
import { shouldSnooze, snoozeSupport } from "../lib/sessionState.js";
import { studyPlanPrompt } from "../data/scriptedReplies.js";
import CheckInDialog from "./CheckInDialog.js";
import { toast } from "./toast.js";
import { markForReveal } from "./reveal.js";
import { beginRequest, endRequest, stopActiveRequest } from "./requestControl.js";
import { timeGreeting } from "../lib/chatTools.js";
import { useAppConfig } from "./useAppConfig.js";
import { sanitize } from "../lib/sanitizer.js";
import { ArrowDown } from "lucide-react";
import { recordShown } from "../lib/rules.js";
import { planTurn } from "../lib/chatTurn.js";
import { safetyReplyText } from "../lib/safetyCategories.js";

// Phase 3: at most this many recent, sanitized messages go to the provider.
const PROVIDER_WINDOW = 10;

// Only the original four nudges are reworded by /api/nudge. Guideline cards
// (check-in, help request, ...) always show their approved text at once.
const REWORDABLE = new Set(["direct_answer", "break", "personal_info", "support"]);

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


async function askProvider(forProvider, lang, options) {
  const controller = beginRequest();
  try {
    const reply = await getReply(forProvider, lang, { ...options, signal: controller.signal });
    const fallback = reply === fallbackReply(lang) || reply === imageErrorReply(lang);
    return { reply, fallback, stopped: false };
  } catch (err) {
    if (err?.name === "AbortError") {
      toast("stopped");
      return { reply: "", fallback: false, stopped: true };
    }
    return { reply: fallbackReply(lang), fallback: true, stopped: false };
  } finally {
    endRequest(controller);
  }
}

/** Only recent, sanitized, non-blocked messages may go to the provider. */
function providerWindow(list) {
  return list
    .filter((m) => !m.blockGemini && !m.stopped && String(m.text ?? "").trim() !== "")
    .slice(-PROVIDER_WINDOW)
    .map((m) => ({ role: m.role, text: sanitize(m.text) }));
}

/**
 * Runs the rules, stores the user message, asks the provider, stores the reply
 * (with at most one nudge) and updates the session counters.
 * Kept outside the component: it runs only from event handlers.
 * @param {{ text: string, attachment: {name: string, size: number, text: string} | null,
 *   rawAttachmentText: string, image: {data: string} | null, replaceFromId?: string }} input
 *   replaceFromId: edit of the last user message. That message and everything
 *   after it (its bot reply) are replaced; the edited text then goes through
 *   the normal flow (rules, serious-phrase block, provider).
 */
async function sendMessage(
  { text, attachment = null, rawAttachmentText = "", image = null, replaceFromId = null },
  setPendingChatId,
) {
  const st = getState(); // fresh values, not a stale render
  const at = Date.now();
  // Rules run on every message (lib/chatTurn.js -> lib/rules.js). Gemini never decides.
  // The raw file text is checked here too (serious phrase / personal info); it is not stored.
  const { nudge, blockGemini, safety, scripted, lang: msgLang, nextLowMoodCount, nextSession } = planTurn({
    text,
    now: at,
    sessionStart: st.sessionStart,
    lowMoodCount: st.lowMoodCount,
    nudgeHistory: st.nudgeHistory,
    fakeHour: st.fakeHour,
    fakeSession: st.fakeSession,
    attachmentText: rawAttachmentText,
    session: st.session,
    uiLang: st.lang,
  });

  const userMsg = {
    id: newId(),
    role: "user",
    text,
    at,
    blockGemini,
    // Only the masked file text is kept (for Regenerate). Image data is never stored.
    ...(attachment ? { attachment: { name: attachment.name, size: attachment.size, text: attachment.text } } : {}),
    ...(image ? { hasImage: true } : {}),
  };
  let withUser = [];
  const chatId = actions.updateMessages(st.activeChatId, (list) => {
    const cut = replaceFromId ? list.findIndex((m) => m.id === replaceFromId) : -1;
    withUser = [...(cut === -1 ? list : list.slice(0, cut)), userMsg];
    return withUser;
  });
  setPendingChatId(chatId);

  // Messages the rules block (safety categories, also in a file, and the
  // guideline scripted replies) never leave the browser. Fixed replies and
  // cards use the message language (G10), else the UI language.
  const lang = st.lang;
  const fixedReply = safety
    ? safetyReplyText(safety, text, lang)
    : scripted
      ? scriptedReplyText(scripted, msgLang)
      : blockedReply(lang);
  const result = userMsg.blockGemini
    ? { reply: fixedReply, fallback: false, stopped: false }
    : await askProvider(providerWindow(withUser), lang, {
        attachment: attachment ? { name: attachment.name, text: attachment.text } : null,
        image,
        style: st.responseStyle,
        learningSupport: st.learningSupport,
      });

  // The nudge waits (max 3 s) for optional wording from /api/nudge, then shows.
  // A self-harm Support card (crisis) shows at once with 999 and the verified
  // helplines inline; it is never reworded.
  const crisis = Boolean(nudge && safety && nudge.id === "support");
  const reword = Boolean(nudge && !crisis && REWORDABLE.has(nudge.id));
  const botMsg = {
    id: newId(),
    role: "bot",
    text: result.reply,
    at: Date.now(),
    ...(result.fallback ? { fallback: true } : {}),
    ...(result.stopped ? { stopped: true } : {}),
    // G6 (b): the distress reply has two buttons (Study plan, Support).
    ...(scripted === "distress" ? { replyActions: ["study_plan", "support"], replyLang: msgLang } : {}),
    nudge: nudge
      ? { id: nudge.id, choice: null, pending: reword, lang: msgLang, ...(crisis ? { crisis: true } : {}) }
      : null,
  };
  if (!result.stopped) markForReveal(botMsg.id);
  actions.updateMessages(chatId, (list) => [...list, botMsg]);

  const latest = getState();
  const history = nudge ? recordShown(latest.nudgeHistory, nudge.id, at) : latest.nudgeHistory;
  // After the support nudge is shown, the low-mood count starts again (planTurn).
  actions.setCounters(nextLowMoodCount, history);
  actions.setSession(nextSession);
  setPendingChatId(null);

  if (reword) {
    const wording = await getNudgeWording(nudge.id, msgLang);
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
                  ...(wording ? { wording: { lang: msgLang, text: wording } } : {}),
                },
              }
            : m,
        ),
      { moveToTop: false },
    );
  }
}

/** True if the bot message is the last one and its question may be asked again. */
function canRegenerate(messages, botId) {
  const idx = messages.findIndex((m) => m.id === botId);
  if (idx !== messages.length - 1 || idx < 1) return false;
  const user = messages[idx - 1];
  return user.role === "user" && !user.blockGemini && !user.hasImage;
}

/**
 * Asks again for the LAST bot reply (uses one request). Rules are not run
 * again (no new user message), and the nudge card stays as it was.
 */
async function regenerate(chatId, botId, setPendingChatId) {
  const st = getState();
  const chat = st.chats.find((c) => c.id === chatId);
  if (!chat || !canRegenerate(chat.messages, botId)) return;
  const idx = chat.messages.findIndex((m) => m.id === botId);
  const user = chat.messages[idx - 1];
  setPendingChatId(chatId);
  const result = await askProvider(providerWindow(chat.messages.slice(0, idx)), st.lang, {
    attachment: user.attachment ? { name: user.attachment.name, text: user.attachment.text } : null,
    style: st.responseStyle,
    learningSupport: st.learningSupport,
  });
  if (!result.stopped) markForReveal(botId);
  actions.updateMessages(
    chatId,
    (list) =>
      list.map((m) => {
        if (m.id !== botId) return m;
        const next = { ...m, text: result.reply, at: Date.now() };
        delete next.fallback;
        delete next.stopped;
        if (result.fallback) next.fallback = true;
        if (result.stopped) next.stopped = true;
        return next;
      }),
    { moveToTop: false },
  );
  setPendingChatId(null);
}

export default function ChatView() {
  const s = useAppState();
  const t = UI[s.lang];
  const messages = activeMessages(s);
  const [pendingChatId, setPendingChatId] = useState(null);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [atBottom, setAtBottom] = useState(true);
  const scrollRef = useRef(null);
  const endRef = useRef(null);

  const typing = pendingChatId !== null && pendingChatId === s.activeChatId;

  const lastNudgePending = messages.at(-1)?.nudge?.pending === true;

  // Auto-scroll to the newest message (instant when reduced motion is on).
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: scrollBehavior() });
  }, [messages.length, typing, s.activeChatId, lastNudgePending]);

  // The input moves from the centre to the bottom after the first message:
  // keep keyboard focus in it (only after a send, never on page load).
  const empty = messages.length === 0 && !typing;
  const refocus = useRef(false);
  useEffect(() => {
    if (refocus.current && !empty) {
      refocus.current = false;
      document.getElementById("chat-input")?.focus({ preventScroll: true });
    }
  }, [empty]);

  function handleScroll() {
    const el = scrollRef.current;
    if (!el) return;
    const bottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    atBottomRef.current = bottom;
    setAtBottom(bottom);
  }

  // While a reply is revealed (or a nudge card appears) the list grows:
  // stay pinned to the bottom if the user was already there.
  const atBottomRef = useRef(true);
  const listRef = useRef(null);
  const hasList = messages.length > 0 || typing;
  useEffect(() => {
    const list = listRef.current;
    if (!list || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      if (atBottomRef.current) endRef.current?.scrollIntoView({ block: "end" });
    });
    ro.observe(list);
    return () => ro.disconnect();
  }, [hasList, s.activeChatId]);

  function scrollToBottom() {
    endRef.current?.scrollIntoView({ block: "end", behavior: scrollBehavior() });
  }

  const config = useAppConfig();
  const demoOnly = DEMO_ONLY || config?.demoOnly === true;
  // A demo persona's seeded conversation (lib/personaDemos.js) is read-only.
  const activeChat = s.chats.find((c) => c.id === s.activeChatId);
  const readOnly = activeChat?.readOnly === true;

  async function handleSend(input) {
    if (demoOnly || readOnly || pendingChatId !== null) return;
    if (empty) refocus.current = true;
    await sendMessage(typeof input === "string" ? { text: input } : input, setPendingChatId);
  }

  async function handleRegenerate(botId) {
    if (demoOnly || readOnly || pendingChatId !== null || !s.activeChatId) return;
    await regenerate(s.activeChatId, botId, setPendingChatId);
  }

  /** Edit of the last user message: replaced, its reply removed, sent again (one request). */
  async function handleEdit(message, text) {
    if (demoOnly || readOnly || pendingChatId !== null) return;
    await sendMessage(
      {
        text,
        attachment: message.attachment ?? null,
        // Only the masked file text is kept; the rules check it again.
        rawAttachmentText: message.attachment?.text ?? "",
        replaceFromId: message.id,
      },
      setPendingChatId,
    );
  }

  function handleFeedback(messageId, value) {
    const now = actions.setFeedback(messageId, value);
    toast(now ? "feedbackSaved" : "feedbackRemoved");
  }

  function handleChoice(messageId, choice) {
    // G5: one "not now" on a non-serious Support card switches them off for this session.
    const message = messages.find((m) => m.id === messageId);
    // Seeded demo cards never change the real session counters.
    if (!message?.seed && shouldSnooze(message?.nudge, choice)) actions.setSession(snoozeSupport(getState().session));
    actions.updateMessages(
      s.activeChatId,
      (list) =>
        list.map((m) =>
          m.id === messageId && m.nudge ? { ...m, nudge: { ...m.nudge, choice } } : m,
        ),
      { moveToTop: false },
    );
  }

  /** Card or reply buttons: "check_in" opens the check-in, "study_plan" asks for a plan. */
  function handleAction(action, lang) {
    if (action === "check_in") setCheckInOpen(true);
    if (action === "study_plan" && !demoOnly) handleSend(studyPlanPrompt[lang === "bn" ? "bn" : "en"]);
  }

  const checkInDialog = checkInOpen && (
    <CheckInDialog lang={s.lang} onClose={() => setCheckInOpen(false)} />
  );

  if (!s.hydrated) {
    return <main className="flex-1" aria-busy="true" />;
  }

  const lastUserId = messages.findLast((m) => m.role === "user")?.id;

  const composer = demoOnly ? (
    <div className="flex flex-col items-center gap-3 rounded-input border border-line bg-surface p-3 text-center shadow-input sm:flex-row sm:justify-between sm:pl-5 sm:text-left">
      <p className="text-item text-fg">{t.demoOnlyNote}</p>
      <Link
        href="/demo"
        className="inline-flex h-8 shrink-0 items-center rounded-full bg-[#4f46e5] px-3.5 text-label font-medium text-white hover:bg-[#4338ca]"
      >
        {t.demoOnlyButton}
      </Link>
    </div>
  ) : readOnly ? (
    <div className="flex flex-col items-center gap-3 rounded-input border border-line bg-surface p-3 text-center shadow-input sm:flex-row sm:justify-between sm:pl-5 sm:text-left">
      <p className="text-item text-fg">{t.account.readOnly}</p>
      <button
        type="button"
        onClick={() => actions.newChat()}
        className="inline-flex h-8 shrink-0 items-center rounded-full bg-[#4f46e5] px-3.5 text-label font-medium text-white hover:bg-[#4338ca]"
      >
        {t.newChat}
      </button>
    </div>
  ) : (
    <Composer
      onSend={handleSend}
      onStop={stopActiveRequest}
      pending={pendingChatId !== null}
      t={t}
      lang={s.lang}
      config={config}
      onCheckIn={() => setCheckInOpen(true)}
    />
  );

  const temporaryNote = s.temporaryMode && !demoOnly && (
    <p className="mb-2 text-center text-caption text-muted">{t.temporaryHint}</p>
  );

  const safetyLine = (
    <p className="mt-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-caption text-muted">
      {config && (
        <span className="rounded-full border border-line px-2 leading-5 tabular-nums">{config.modelLabel}</span>
      )}
      <span>{t.note}</span>
    </p>
  );

  // Empty chat: greeting, the input centred under it, suggestion pills,
  // and a faint link to the persona demo. After the first message the input
  // moves to the bottom.
  if (empty) {
    return (
      <main className="relative flex min-h-0 flex-1 flex-col overflow-y-auto">
        <div className="relative mx-auto flex w-full max-w-[720px] flex-1 flex-col justify-center px-4 pb-[8vh] pt-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[40%] h-[420px] w-[640px] max-w-full -translate-x-1/2 -translate-y-1/2 opacity-60 dark:opacity-100"
            style={{
              background:
                "radial-gradient(closest-side, rgb(79 70 229 / 0.09), rgb(14 165 233 / 0.05) 55%, rgb(14 165 233 / 0) 100%)",
            }}
          />
          <p className="relative mb-1 text-center text-title font-medium text-muted">
            {timeGreeting(new Date().getHours(), s.lang)}
          </p>
          <h1 className="text-accent-gradient relative mb-7 text-center text-hero font-semibold tracking-[-0.02em]">
            {t.greeting}
          </h1>
          <div className="relative">
            {temporaryNote}
            {composer}
            {safetyLine}
          </div>
          <ul className="relative mt-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-center">
            {/* G1: the optional check-in stays reachable from the quick actions. */}
            <li>
              <button
                type="button"
                onClick={() => setCheckInOpen(true)}
                className="w-full rounded-card border border-dashed border-line bg-surface px-3.5 py-2 text-left text-label text-fg/80 transition-colors hover:bg-subtle hover:text-fg sm:w-auto sm:rounded-full sm:py-1.5 sm:text-center"
              >
                {t.checkInAction}
              </button>
            </li>
            {t.examples.map((example) => (
              <li key={example}>
                <button
                  type="button"
                  onClick={() => handleSend(example)}
                  disabled={demoOnly}
                  className="w-full rounded-card border border-line bg-surface px-3.5 py-2 text-left text-label text-fg/80 transition-colors hover:bg-subtle hover:text-fg disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:rounded-full sm:py-1.5 sm:text-center"
                >
                  {example}
                </button>
              </li>
            ))}
          </ul>
        </div>
        {checkInDialog}
      </main>
    );
  }

  return (
    <main className="relative flex min-h-0 flex-1 flex-col">
      <div ref={scrollRef} onScroll={handleScroll} className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[720px] px-4">
          <h1 className="sr-only">{t.appName}</h1>
          {activeChat?.seed && (
            <div className="sticky top-0 z-10 -mx-4 flex flex-wrap items-center gap-2 border-b border-line bg-app/95 px-4 py-2 backdrop-blur">
              <span className="rounded-full border border-line px-2 text-caption font-medium text-muted">{t.account.demoBadge}</span>
              <span className="min-w-0 flex-1 truncate text-label font-medium">
                {activeChat.titles?.[s.lang] ?? activeChat.title}
              </span>
              <span className="basis-full text-caption text-muted sm:basis-auto">{t.account.demoBanner}</span>
            </div>
          )}
          <ul ref={listRef} className="flex flex-col gap-6 pb-8 pt-4" aria-live="polite">
            {messages.map((m) =>
              m.role === "user" ? (
                <UserMessage
                  key={m.id}
                  message={m}
                  t={t}
                  lang={s.lang}
                  onEdit={
                    m.id === lastUserId && !m.hasImage && !demoOnly && !readOnly && pendingChatId === null
                      ? (text) => handleEdit(m, text)
                      : undefined
                  }
                />
              ) : (
                <BotMessage
                  key={m.id}
                  message={m}
                  lang={s.lang}
                  t={t}
                  onChoice={(choice) => handleChoice(m.id, choice)}
                  onAction={handleAction}
                  feedback={s.feedback[m.id] ?? null}
                  onFeedback={(value) => handleFeedback(m.id, value)}
                  onRegenerate={
                    !demoOnly && !readOnly && pendingChatId === null && canRegenerate(messages, m.id)
                      ? () => handleRegenerate(m.id)
                      : undefined
                  }
                />
              ),
            )}
            {typing && <TypingIndicator t={t} />}
          </ul>
          <div ref={endRef} />
        </div>
      </div>

      <div className="relative mx-auto w-full max-w-[720px] px-4 pb-3">
        {/* Soft fade above the input. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-6 h-6 bg-gradient-to-t from-app to-transparent" />
        {!atBottom && (
          <button
            type="button"
            onClick={scrollToBottom}
            aria-label={t.scrollToBottom}
            className="absolute -top-12 left-1/2 inline-flex h-8 w-8 -translate-x-1/2 items-center justify-center rounded-full border border-line bg-surface text-muted shadow-input hover:text-fg"
          >
            <ArrowDown className="h-4 w-4" aria-hidden />
          </button>
        )}
        {temporaryNote}
        {composer}
        {safetyLine}
      </div>
      {checkInDialog}
    </main>
  );
}
