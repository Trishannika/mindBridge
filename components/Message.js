"use client";

// components/Message.js
// User: right-aligned bubble (max 78%, radius 18px). Bot: 28px logo + markdown text, no bubble,
// with hover actions (copy, regenerate on the last reply, thumbs up/down) and a hover timestamp.
// New replies are revealed word by word (components/reveal.js); the nudge card, a separate
// component placed below the bot text (never part of the reply), appears after the reveal.
// The last user message can be edited inline (Save sends it again through the normal flow).
// Displayed text is masked with sanitize() (phone, email, long numbers).

import { useState } from "react";
import { Check, Copy, FileText, ImageIcon, Pencil, RotateCcw, ThumbsDown, ThumbsUp } from "lucide-react";
import { useReveal } from "./reveal.js";
import { MAX_CHARS } from "../lib/chatProvider.js";
import Logo from "./Logo.js";
import Markdown from "./Markdown.js";
import NudgeCard from "./NudgeCard.js";
import { useCopy } from "./useCopy.js";
import { toast } from "./toast.js";
import { formatBytes } from "./imageTools.js";
import { sanitize } from "../lib/sanitizer.js";
import Link from "next/link";
import { replyActions } from "../data/scriptedReplies.js";
import { seedMessageView } from "../lib/personaDemos.js";
import { actions as storeActions } from "./appStore.js";

function formatTime(at, lang) {
  if (!Number.isFinite(at)) return "";
  return new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", { hour: "2-digit", minute: "2-digit" }).format(at);
}

/** Time shown on hover / keyboard focus of the message. */
function Timestamp({ at, lang, t, className = "" }) {
  const time = formatTime(at, lang);
  if (!time) return null;
  return (
    <time
      dateTime={new Date(at).toISOString()}
      title={`${t.sentAt} ${time}`}
      className={`text-caption text-muted opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 ${className}`}
    >
      {time}
    </time>
  );
}

function EditBox({ initial, t, onSave, onCancel }) {
  const [value, setValue] = useState(initial);
  const clean = value.trim();
  const tooLong = value.length > MAX_CHARS;
  const canSave = clean !== "" && !tooLong && clean !== initial.trim();
  return (
    <form
      className="w-full max-w-[78%] rounded-bubble border border-line bg-surface p-2.5 shadow-input focus-within:border-accent/50 focus-within:ring-2 focus-within:ring-ring"
      onSubmit={(e) => {
        e.preventDefault();
        if (canSave) onSave(clean);
      }}
    >
      <label className="sr-only" htmlFor="edit-last-message">
        {t.editMessage}
      </label>
      <textarea
        id="edit-last-message"
        autoFocus
        rows={3}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.stopPropagation();
            onCancel();
          } else if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            if (canSave) onSave(clean);
          }
        }}
        className="block w-full resize-none border-0 bg-transparent px-1 text-body text-fg outline-none focus:outline-none focus-visible:outline-none"
      />
      {tooLong && <p className="px-1 text-caption text-danger">{t.tooLong(MAX_CHARS)}</p>}
      <div className="mt-2 flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex h-8 items-center rounded-full border border-line bg-surface px-3.5 text-label font-medium transition-colors hover:bg-hover active:bg-surface-3"
        >
          {t.cancel}
        </button>
        <button
          type="submit"
          disabled={!canSave}
          title={t.usesOneRequest}
          className="inline-flex h-8 items-center rounded-full bg-primary px-3.5 text-label font-medium text-primary-fg hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {t.save}
        </button>
      </div>
    </form>
  );
}

/** @param {{ onEdit?: (text: string) => void }} props  onEdit only on the last user message. */
export function UserMessage({ message, t, lang, onEdit }) {
  const a = message.attachment;
  const [editing, setEditing] = useState(false);
  if (editing && onEdit) {
    return (
      <li className="flex flex-col items-end">
        <EditBox
          initial={message.text}
          t={t}
          onCancel={() => setEditing(false)}
          onSave={(text) => {
            setEditing(false);
            onEdit(text);
          }}
        />
      </li>
    );
  }
  return (
    <li className="group flex animate-msg-in flex-col items-end gap-1">
      <span className="sr-only">{t.you}: </span>
      {(a || message.hasImage) && (
        <div className="flex max-w-[78%] flex-wrap justify-end gap-1.5">
          {a && (
            <span className="inline-flex h-8 max-w-full items-center gap-1.5 rounded-control border border-line bg-surface px-2.5 text-caption">
              <FileText className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden />
              <span className="truncate font-medium">{a.name}</span>
              {Number.isFinite(a.size) && <span className="text-muted">{formatBytes(a.size)}</span>}
            </span>
          )}
          {message.hasImage && (
            <span className="inline-flex h-8 items-center gap-1.5 rounded-control border border-line bg-surface px-2.5 text-caption">
              <ImageIcon className="h-3.5 w-3.5 text-muted" aria-hidden />
              {t.image}
            </span>
          )}
        </div>
      )}
      <div className="flex w-full items-end justify-end gap-2">
        <Timestamp at={message.at} lang={lang} t={t} className="mb-1 shrink-0" />
        {onEdit && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            aria-label={`${t.editMessage} (${t.usesOneRequest})`}
            title={`${t.editMessage} (${t.usesOneRequest})`}
            className="mb-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-control text-muted transition-[opacity,color,background-color] hover:bg-hover hover:text-fg active:bg-surface-3 focus-visible:opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100"
          >
            <Pencil className="h-[15px] w-[15px]" strokeWidth={1.75} aria-hidden />
          </button>
        )}
        <div className="max-w-[78%] whitespace-pre-wrap break-words rounded-bubble rounded-br-[var(--radius-sm)] bg-bubble px-4 py-2.5 text-body text-fg">
          {sanitize(message.text)}
        </div>
      </div>
    </li>
  );
}

export function BotMessage({ message, lang, t, onChoice, onAction, onRegenerate, feedback, onFeedback }) {
  const { copied, copy } = useCopy();
  // Seeded persona demo message: texts come from the data files (no network).
  const seed = message.seed ? seedMessageView(message, lang) : null;
  const text = sanitize(seed ? seed.text : message.text);
  const reveal = useReveal(message.id, text);
  const labels = { code: t.code, copy: t.copy, copyCode: t.copyCode, copied: t.copied };
  const action =
    "inline-flex h-7 w-7 items-center justify-center rounded-control text-muted transition-[opacity,color,background-color] hover:bg-hover hover:text-fg active:bg-surface-3 focus-visible:opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100";

  async function handleCopy() {
    await copy(text);
    toast("copied");
  }

  return (
    <li className="group flex animate-msg-in gap-3.5">
      <Logo size={28} className="mt-0.5" />
      <div className="min-w-0 flex-1 pt-0.5">
        <span className="sr-only">{t.bot}: </span>
        {message.stopped ? (
          <p className="text-item italic text-muted">{t.stopped}</p>
        ) : reveal.revealing ? (
          // Click shows the whole reply at once (Esc too, see reveal.js).
          <div onClick={reveal.finish} className="cursor-default" aria-busy="true">
            <Markdown text={reveal.text} labels={labels} />
          </div>
        ) : (
          <Markdown text={text} labels={labels} />
        )}
        {message.fallback && <p className="mt-1 text-caption text-muted">{t.fallbackNote}</p>}
        {message.fallback && typeof message.fallbackReason === "string" && /^[a-z_]{1,32}$/.test(message.fallbackReason) && (
          <p className="text-caption text-muted">
            {t.fallbackReason} {message.fallbackReason}
          </p>
        )}
        {/* Buttons under a fixed reply: distress (G6 b) and the check-in closing message (G1). */}
        {Array.isArray(message.replyActions) && !reveal.revealing && (
          <ReplyButtons
            actions={message.replyActions}
            lang={message.replyLang ?? lang}
            onAction={(action, l) => onAction?.(action, l, message.id)}
            seeded={Boolean(seed)}
          />
        )}
        {seed?.notice && (
          <aside className="mt-3 rounded-card border border-warning/40 bg-warning-soft px-4 py-3 text-item" lang={message.replyLang}>
            <p className="font-medium">{seed.notice.title}</p>
            <p className="mt-1 text-muted">{seed.notice.text}</p>
          </aside>
        )}
        {message.nudge && !message.nudge.pending && !reveal.revealing && (
          <NudgeCard
            seeded={Boolean(seed)}
            triggerId={message.nudge.id}
            choice={message.nudge.choice}
            onChoice={onChoice}
            lang={message.nudge.lang ?? lang}
            text={message.nudge.wording?.lang === (message.nudge.lang ?? lang) ? message.nudge.wording.text : undefined}
            crisis={message.nudge.crisis === true}
            lines={message.nudge.lines === true}
            variant={message.nudge.variant ?? 0}
            onAction={onAction}
          />
        )}
        {seed && seed.chips.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {seed.chips.map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => storeActions.openGuides(chip.id)}
                className="inline-flex h-6 items-center rounded-full border border-line bg-surface-2 px-2.5 text-caption font-medium text-muted transition-colors hover:border-accent/50 hover:text-accent active:bg-surface-3"
              >
                {chip.label}
              </button>
            ))}
          </div>
        )}
        {/* Actions for the reply (copy, regenerate). The nudge card above is separate. */}
        <div className="-ml-1.5 mt-1 flex h-7 items-center gap-0.5">
          {!message.stopped && (
            <button
              type="button"
              onClick={handleCopy}
              aria-label={copied ? t.copied : t.copyReply}
              title={copied ? t.copied : t.copyReply}
              className={action}
            >
              {copied ? <Check className="h-[15px] w-[15px]" aria-hidden /> : <Copy className="h-[15px] w-[15px]" strokeWidth={1.75} aria-hidden />}
            </button>
          )}
          {onFeedback && !message.stopped && (
            <>
              <button
                type="button"
                onClick={() => onFeedback("up")}
                aria-pressed={feedback === "up"}
                aria-label={t.goodReply}
                title={t.goodReply}
                className={`${action} ${feedback === "up" ? "text-accent lg:opacity-100" : ""}`}
              >
                <ThumbsUp className={`h-[15px] w-[15px] ${feedback === "up" ? "fill-current" : ""}`} strokeWidth={1.75} aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => onFeedback("down")}
                aria-pressed={feedback === "down"}
                aria-label={t.badReply}
                title={t.badReply}
                className={`${action} ${feedback === "down" ? "text-accent lg:opacity-100" : ""}`}
              >
                <ThumbsDown className={`h-[15px] w-[15px] ${feedback === "down" ? "fill-current" : ""}`} strokeWidth={1.75} aria-hidden />
              </button>
            </>
          )}
          {onRegenerate && (
            <button type="button" onClick={onRegenerate} aria-label={t.regenerate} title={t.regenerate} className={action}>
              <RotateCcw className="h-[15px] w-[15px]" strokeWidth={1.75} aria-hidden />
            </button>
          )}
          <Timestamp at={message.at} lang={lang} t={t} className="ml-1" />
        </div>
      </div>
    </li>
  );
}

export function TypingIndicator({ t }) {
  return (
    <li className="flex animate-msg-in gap-3.5">
      <Logo size={28} />
      <div className="flex h-7 items-center gap-1" role="status" aria-label={t.typing}>
        {[0, 160, 320].map((delay) => (
          <span
            key={delay}
            className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted motion-reduce:animate-none"
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </div>
    </li>
  );
}

// Reply buttons in display order. "support" and "ways" are links to /support
// (opened only on a tap); the others call onAction.
const REPLY_BUTTON_ORDER = ["continue_check_in", "study_plan", "support", "ways", "done"];
const REPLY_LINKS = new Set(["support", "ways"]);

/**
 * Buttons under a fixed reply: "Study plan" and "Support" (distress, G6 b);
 * the check-in closing message (G1) adds "Ways to reach people",
 * "Continue check-in" and "Done". In a seeded demo chat only "Continue
 * check-in" works (it opens the check-in in a new chat); the other action
 * buttons are shown but disabled.
 */
const SEEDED_ACTIONS = new Set(["continue_check_in"]);
function ReplyButtons({ actions, lang, onAction, seeded = false }) {
  const pill =
    "inline-flex h-8 items-center rounded-full border border-line bg-surface px-3.5 text-label font-medium text-fg transition-colors hover:border-accent/60 hover:bg-accent-soft hover:text-accent active:bg-surface-3 disabled:cursor-default disabled:opacity-70 disabled:hover:border-line disabled:hover:bg-surface disabled:hover:text-fg";
  const l = lang === "bn" ? "bn" : "en";
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {REPLY_BUTTON_ORDER.filter((id) => actions.includes(id) && replyActions[id]).map((id) =>
        REPLY_LINKS.has(id) ? (
          <Link key={id} href="/support" className={pill}>
            {replyActions[id][l]}
          </Link>
        ) : (
          <button
            key={id}
            type="button"
            className={pill}
            disabled={!onAction || (seeded && !SEEDED_ACTIONS.has(id))}
            onClick={() => onAction?.(id, l)}
          >
            {replyActions[id][l]}
          </button>
        ),
      )}
    </div>
  );
}
