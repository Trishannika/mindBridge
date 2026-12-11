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
  getReply,
  imageErrorReply,
  scriptedReplyText,
} from "../lib/chatProvider.js";
import { shouldSnooze, snoozeSupport } from "../lib/sessionState.js";
import { scriptedReplies, studyPlanPrompt } from "../data/scriptedReplies.js";
import { safetyReplies } from "../data/safetyReplies.js";
import { nudgeTexts } from "../data/nudgeTexts.js";
import { fixedReplyDelay, lastFixedVariant, lastNudgeVariant, pickVariant, variantList } from "../lib/fixedReplies.js";
import CheckInDialog from "./CheckInDialog.js";
import { closingMessage, ENDING_FIXED_KEY, settleAnswers } from "../lib/checkIn.js";
import { toast } from "./toast.js";
import { markForReveal } from "./reveal.js";
import { beginRequest, endRequest, stopActiveRequest } from "./requestControl.js";
import { useAppConfig } from "./useAppConfig.js";
import { sanitize } from "../lib/sanitizer.js";
import { ArrowDown, ArrowUp, BookOpen, ClipboardCheck, FileText, ListTodo, Lock, Plus, Sparkles } from "lucide-react";
import Logo from "./Logo.js";
import { ChatSkeleton } from "./Skeleton.js";

const SUGGESTION_ICONS = { plan: ListTodo, explain: BookOpen, summary: FileText, quiz: Sparkles };
import { recordShown } from "../lib/rules.js";
import { scrollPlan } from "../lib/scrollPlan.js";
import { planTurn } from "../lib/chatTurn.js";
import { visibleNudge } from "../lib/nudgePrefs.js";
import { safetyReplyKey, safetyReplyText } from "../lib/safetyCategories.js";

// Phase 3: at most this many recent, sanitized messages go to the provider.
const PROVIDER_WINDOW = 10;

// Nudge cards show one of the 3 approved wording variants of
// data/nudgeTexts.js at once. The browser no longer asks /api/nudge to reword
// them: the multi-line approved texts are longer than the route's 200-character
// output limit, so a rewording would always fall back to the same text, and
// it would break the "no variant twice in a row" rule. The route is unchanged.

// Public demo mode (NEXT_PUBLIC_DEMO_ONLY, not a secret): the chat input is
// disabled and visitors are sent to the persona demo (/demo). The server enforces the
// same rule with DEMO_ONLY (Gemini is never called).
const DEMO_ONLY = process.env.NEXT_PUBLIC_DEMO_ONLY === "true";

function prefersReducedMotion() {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return true;
  }
}

function scrollBehavior() {
  return prefersReducedMotion() ? "auto" : "smooth";
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Number of wording variants of a fixed text entry. */
const variantCount = (entry) => variantList(entry, "en").length;

function newId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}


async function askProvider(forProvider, lang, options) {
  const controller = beginRequest();
  try {
    let reason = null;
    const reply = await getReply(forProvider, lang, {
      ...options,
      signal: controller.signal,
      onFallbackReason: (code) => (reason = code),
    });
    const fallback = reply === fallbackReply(lang) || reply === imageErrorReply(lang);
    return { reply, fallback, stopped: false, ...(fallback && reason ? { reason } : {}) };
  } catch (err) {
    if (err?.name === "AbortError") {
      toast("stopped");
      return { reply: "", fallback: false, stopped: true };
    }
    return { reply: fallbackReply(lang), fallback: true, stopped: false, reason: "other" };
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
  const { nudge: plannedNudge, blockGemini, safety, scripted, lang: msgLang, nextLowMoodCount, nextSession } = planTurn({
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
    // Cards already shown in this chat (rule 1: "try it yourself first" once per chat).
    chatNudges: (st.chats.find((c) => c.id === st.activeChatId)?.messages ?? [])
      .map((m) => m.nudge?.id)
      .filter(Boolean),
  });
  // Settings > Nudges may hide some cards (break, try-it-first, privacy).
  // Display only: the rules, the Gemini block and the fixed replies are
  // unchanged, and Support for serious topics is always shown (lib/nudgePrefs.js).
  const nudge = visibleNudge(plannedNudge, st.nudgePrefs, { safety });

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
  // A fixed reply uses one of its 3 wording variants, never the same one as
  // the last time this reply appeared in the conversation (lib/fixedReplies.js).
  const lang = st.lang;
  let fixed = null;
  if (userMsg.blockGemini && (safety || scripted)) {
    const replyKey = safety ? safetyReplyKey(safety) : scriptedReplies[scripted] ? scripted : "neutral";
    const key = `${safety ? "safety" : "scripted"}.${replyKey}`;
    const entry = safety ? safetyReplies[replyKey] : scriptedReplies[replyKey];
    fixed = { key, variant: pickVariant(variantCount(entry), lastFixedVariant(withUser, key)) };
  }
  const fixedReply = safety
    ? safetyReplyText(safety, text, lang, fixed.variant)
    : scripted
      ? scriptedReplyText(scripted, msgLang, fixed.variant)
      : blockedReply(lang);
  // Fixed replies appear after a short typing pause (600 to 900 ms; none with
  // reduced motion), like a normal reply. Nothing is sent anywhere meanwhile.
  if (userMsg.blockGemini) await sleep(fixedReplyDelay(prefersReducedMotion()));
  const result = userMsg.blockGemini
    ? { reply: fixedReply, fallback: false, stopped: false }
    : await askProvider(providerWindow(withUser), lang, {
        attachment: attachment ? { name: attachment.name, text: attachment.text } : null,
        image,
        style: st.responseStyle,
        learningSupport: st.learningSupport,
      });

  // The nudge card shows after the reply with one of its approved wording
  // variants (not the one shown last time in this conversation). A self-harm
  // Support card (crisis) lists 999 and the verified helplines inline.
  const crisis = Boolean(nudge && safety && nudge.id === "support");
  const nudgeVariant =
    nudge && nudgeTexts[nudge.id] ? pickVariant(variantCount(nudgeTexts[nudge.id]), lastNudgeVariant(withUser, nudge.id)) : 0;
  const botMsg = {
    id: newId(),
    role: "bot",
    text: result.reply,
    at: Date.now(),
    ...(result.fallback ? { fallback: true } : {}),
    // Reason code only (for example "quota"), shown under the fallback line.
    ...(result.fallback && result.reason ? { fallbackReason: result.reason } : {}),
    ...(result.stopped ? { stopped: true } : {}),
    // G6 (b): the distress reply has two buttons (Study plan, Support).
    ...(scripted === "distress" ? { replyActions: ["study_plan", "support"], replyLang: msgLang } : {}),
    // Which fixed text and variant this is (no chat text), for the variant rule.
    ...(fixed ? { fixed } : {}),
    nudge: nudge
      ? { id: nudge.id, choice: null, pending: false, lang: msgLang, variant: nudgeVariant, ...(crisis ? { crisis: true } : {}) }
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
        delete next.fallbackReason;
        delete next.stopped;
        if (result.fallback) next.fallback = true;
        if (result.fallback && result.reason) next.fallbackReason = result.reason;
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
  // false | { mode: "new" | "resume", chatId } ("Continue check-in" skips the
  // intro). The dialog shows only while the chat it was opened in is open.
  const [checkInOpen, setCheckInOpen] = useState(false);
  // Typing indicator before the check-in closing message.
  const [closingPending, setClosingPending] = useState(false);
  const [atBottom, setAtBottom] = useState(true);
  const scrollRef = useRef(null);
  const endRef = useRef(null);

  const typing = (pendingChatId !== null && pendingChatId === s.activeChatId) || closingPending;

  const lastNudgePending = messages.at(-1)?.nudge?.pending === true;

  // Scroll position (lib/scrollPlan.js): an opened conversation starts at the
  // TOP; new content follows to the bottom only after the user's own message
  // or while the user is already near the bottom.
  const lastRole = messages.at(-1)?.role ?? null;
  const prevList = useRef(null);
  useEffect(() => {
    const next = { chatId: s.activeChatId, count: messages.length, typing, pending: lastNudgePending, lastRole };
    const plan = scrollPlan(prevList.current, next, atBottomRef.current);
    prevList.current = next;
    const el = scrollRef.current;
    if (plan === "top") {
      if (el) el.scrollTop = 0;
      handleScroll();
      // Opening never arms the bottom pin: cards and fonts that render a
      // moment later must not pull the list down. The user's own scroll or
      // message re-arms it.
      atBottomRef.current = false;
    } else if (plan === "bottom") {
      // Instant: a smooth scroll fires scroll events half-way that would
      // switch the follow mode off. The "scroll to latest" arrow stays smooth.
      atBottomRef.current = true;
      endRef.current?.scrollIntoView({ block: "end" });
    }
  }, [messages.length, typing, s.activeChatId, lastNudgePending, lastRole]);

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
    if (!el) {
      atBottomRef.current = true;
      setAtBottom(true);
      return;
    }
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

  // Read-only demo chats only display their seeded messages. A check-in
  // started from one (its card or "Continue check-in") opens in a NEW chat,
  // so the seeded chat never changes and the closing message goes to the new
  // chat. The dialog is not shown once another chat is opened (see
  // checkInDialog below).
  function openCheckIn(mode = "new") {
    const st = getState();
    if (st.chats.find((c) => c.id === st.activeChatId)?.readOnly) {
      actions.newChat();
      setCheckInOpen({ mode, chatId: null });
      return;
    }
    setCheckInOpen({ mode, chatId: st.activeChatId ?? null });
  }

  /**
   * G1: the check-in ended (last question or Stop). The dialog closes, the
   * answers are deleted unless "keep" is on (lib/checkIn.js), and after a
   * short typing pause the closing message appears as a normal bot message.
   * Nothing is sent anywhere: no Gemini, no API, no telemetry.
   */
  async function handleCheckInFinish(answers, keep) {
    setCheckInOpen(false);
    let local = null;
    let session = null;
    try {
      local = window.localStorage;
      session = window.sessionStorage;
    } catch {
      // storage blocked
    }
    const st = getState();
    const chatId = st.chats.find((c) => c.id === st.activeChatId)?.readOnly ? null : st.activeChatId;
    if (chatId !== st.activeChatId) actions.newChat();
    const list = st.chats.find((c) => c.id === chatId)?.messages ?? [];
    const message = closingMessage({
      answers,
      lang: st.lang,
      lastVariant: lastFixedVariant(list, ENDING_FIXED_KEY),
      supportSnoozed: st.session?.supportSnoozed === true,
    });
    // The answers go as soon as the closing message is decided.
    settleAnswers({ local, session, answers, keep });
    setClosingPending(true);
    await sleep(fixedReplyDelay(prefersReducedMotion()));
    const botMsg = { ...message, id: newId(), at: Date.now() };
    markForReveal(botMsg.id);
    actions.updateMessages(getState().activeChatId, (msgs) => [...msgs, botMsg]);
    setClosingPending(false);
  }

  async function handleSend(input) {
    if (demoOnly || readOnly || pendingChatId !== null || closingPending) return;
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

  /**
   * Card or reply buttons: "check_in" opens the check-in, "continue_check_in"
   * opens it at the first open question, "study_plan" asks for a plan, "done"
   * hides the buttons of that message. Nothing happens in read-only demo chats.
   */
  function handleAction(action, lang, messageId) {
    // Check-in buttons also work from a read-only demo chat (in a new chat).
    if (action === "check_in") openCheckIn("new");
    if (action === "continue_check_in") openCheckIn("resume");
    if (readOnly) return;
    if (action === "study_plan" && !demoOnly) handleSend(studyPlanPrompt[lang === "bn" ? "bn" : "en"]);
    if (action === "done" && messageId) {
      actions.updateMessages(
        s.activeChatId,
        (list) =>
          list.map((m) => {
            if (m.id !== messageId) return m;
            const next = { ...m };
            delete next.replyActions;
            return next;
          }),
        { moveToTop: false },
      );
    }
  }

  const checkInDialog = checkInOpen && !readOnly && checkInOpen.chatId === (s.activeChatId ?? null) && (
    <CheckInDialog
      key={checkInOpen.mode}
      lang={s.lang}
      resume={checkInOpen.mode === "resume"}
      onClose={() => setCheckInOpen(false)}
      onFinish={handleCheckInFinish}
    />
  );

  if (!s.hydrated) {
    return (
      <main className="flex-1" aria-busy="true">
        <ChatSkeleton />
      </main>
    );
  }

  const lastUserId = messages.findLast((m) => m.role === "user")?.id;

  const composer = demoOnly ? (
    <div className="flex flex-col items-center gap-3 rounded-input border border-line bg-surface p-3 text-center shadow-sm sm:flex-row sm:justify-between sm:pl-5 sm:text-left">
      <p className="text-item text-fg">{t.demoOnlyNote}</p>
      <Link
        href="/demo"
        className="inline-flex h-9 shrink-0 items-center rounded-full bg-primary px-4 text-label font-medium text-primary-fg transition-colors hover:bg-primary-hover"
      >
        {t.demoOnlyButton}
      </Link>
    </div>
  ) : readOnly ? (
    // Read-only demo chat: a tidy, disabled-looking composer.
    <div className="flex items-center gap-3 rounded-input border border-line bg-surface-2 py-2.5 pl-4 pr-2.5 shadow-sm">
      <Lock className="h-[18px] w-[18px] shrink-0 text-muted" strokeWidth={1.75} aria-hidden />
      <p className="min-w-0 flex-1 text-label text-muted sm:text-item">{t.account.readOnly}</p>
      <button
        type="button"
        onClick={() => actions.newChat()}
        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-accent-soft px-3 text-label font-medium text-accent transition-colors hover:bg-surface-3"
      >
        <Plus className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden />
        {t.newChat}
      </button>
      <span aria-hidden className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-3 text-faint sm:inline-flex">
        <ArrowUp className="h-[18px] w-[18px]" />
      </span>
    </div>
  ) : (
    <Composer
      onSend={handleSend}
      onStop={stopActiveRequest}
      pending={pendingChatId !== null}
      t={t}
      lang={s.lang}
      config={config}
      onCheckIn={() => openCheckIn("new")}
    />
  );

  const temporaryNote = s.temporaryMode && !demoOnly && (
    <p className="mb-2 text-center text-caption text-muted">{t.temporaryHint}</p>
  );

  const safetyLine = (
    <p className="mt-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-caption text-faint">
      {config && (
        // The top bar shows the model label from md up; here below that.
        <span className="rounded-full border border-line px-2 leading-5 tabular-nums md:hidden">{config.modelLabel}</span>
      )}
      <span>{t.note}</span>
    </p>
  );

  // Empty chat: a compact hero and four suggestion cards in the area above,
  // which only scrolls on very small screens; the input, the safety line and
  // the optional check-in are pinned to the bottom so they are always visible.
  // Sizes follow the viewport height (welcome-* classes in app/globals.css).
  if (empty) {
    return (
      <main className="relative flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex min-h-full w-full max-w-[760px] flex-col px-4">
            <div className="welcome-stack my-auto flex flex-col">
              {/* Hero card: the full logo lockup (mark, wordmark, both tagline
                  lines), the greeting, one line and the survey chip. The teal glow
                  stays inside this card (hero-card utility). */}
              <section
                aria-labelledby="hero-tagline"
                className="welcome-hero hero-card relative overflow-hidden rounded-[var(--radius-lg)] border border-line text-center shadow-sm"
              >
                <div className="flex flex-col items-center">
                  <Logo variant="full" size={40} wordmarkSize="md" align="center" lang={s.lang} />
                  <h1 id="hero-tagline" className="welcome-title font-semibold tracking-[-0.01em] text-fg">
                    {t.greeting}
                  </h1>
                  <p className="welcome-sub max-w-[52ch] text-muted">{t.greetingSub}</p>
                  <p className="welcome-chip inline-flex max-w-full items-center rounded-full border border-accent/40 px-3 py-0.5 font-medium text-accent">
                    <span className="min-w-0">{t.heroChip}</span>
                  </p>
                </div>
              </section>
              {/* Four suggestion cards, 2x2 (title only on narrow phones and short screens). */}
              <ul className="relative grid grid-cols-2 gap-2">
                {t.suggestions.map((sug) => {
                  const Icon = SUGGESTION_ICONS[sug.icon];
                  return (
                    <li key={sug.icon}>
                      <button
                        type="button"
                        onClick={() => handleSend(sug.prompt)}
                        disabled={demoOnly}
                        className="welcome-card group flex h-full w-full items-center gap-2.5 rounded-card border border-line bg-surface text-left min-[480px]:items-start shadow-sm transition-[border-color,background-color,translate] hover:-translate-y-px hover:border-accent/50 hover:bg-hover active:bg-surface-3 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:hover:translate-y-0"
                      >
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-control bg-accent-soft text-accent">
                          <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-label font-medium text-fg sm:text-item">{sug.title}</span>
                          <span className="welcome-card-prompt mt-0.5 line-clamp-2 hidden text-caption text-muted min-[480px]:block">
                            {sug.description ?? sug.prompt}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
        {/* Pinned to the bottom of the chat area. */}
        <div className="welcome-dock relative mx-auto w-full max-w-[760px] shrink-0 px-4">
          {temporaryNote}
          {composer}
          {safetyLine}
          {/* G1: the optional check-in stays reachable from the empty state. */}
          <div className="welcome-checkin flex justify-center">
            <button
              type="button"
              onClick={() => openCheckIn("new")}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line px-3 text-label font-medium text-muted transition-colors hover:bg-hover hover:text-fg active:bg-surface-3"
            >
              <ClipboardCheck className="h-4 w-4" strokeWidth={1.75} aria-hidden />
              {t.checkInAction}
            </button>
          </div>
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
            className="absolute -top-12 right-5 inline-flex h-9 w-9 animate-pop-in items-center justify-center rounded-full border border-line bg-surface text-muted shadow-md transition-colors hover:bg-hover hover:text-fg sm:left-1/2 sm:right-auto sm:-translate-x-1/2"
          >
            <ArrowDown className="h-[18px] w-[18px]" aria-hidden />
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
