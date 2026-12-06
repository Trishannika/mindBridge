"use client";

// components/Message.js
// User: right-aligned bubble (max 78%, radius 18px). Bot: 28px logo + markdown text, no bubble,
// with hover actions (copy, regenerate on the last reply) and a hover timestamp. The nudge card is a separate component placed
// below the bot text (never part of the reply).
// Displayed text is masked with sanitize() (phone, email, long numbers).

import { Check, Copy, FileText, ImageIcon, RotateCcw } from "lucide-react";
import Logo from "./Logo.js";
import Markdown from "./Markdown.js";
import NudgeCard from "./NudgeCard.js";
import { useCopy } from "./useCopy.js";
import { toast } from "./toast.js";
import { formatBytes } from "./imageTools.js";
import { sanitize } from "../lib/sanitizer.js";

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

export function UserMessage({ message, t, lang }) {
  const a = message.attachment;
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
        <div className="max-w-[78%] whitespace-pre-wrap break-words rounded-bubble bg-subtle px-3.5 py-2.5 text-body text-fg">
          {sanitize(message.text)}
        </div>
      </div>
    </li>
  );
}

export function BotMessage({ message, lang, t, onChoice, onRegenerate }) {
  const { copied, copy } = useCopy();
  const text = sanitize(message.text);
  const labels = { code: t.code, copy: t.copy, copyCode: t.copyCode, copied: t.copied };
  const action =
    "inline-flex h-7 w-7 items-center justify-center rounded-control text-muted transition-[opacity,color,background-color] hover:bg-subtle hover:text-fg focus-visible:opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100";

  async function handleCopy() {
    await copy(text);
    toast("copied");
  }

  return (
    <li className="group flex animate-msg-in gap-3.5">
      <Logo size={28} />
      <div className="min-w-0 flex-1 pt-0.5">
        <span className="sr-only">{t.bot}: </span>
        {message.stopped ? (
          <p className="text-item italic text-muted">{t.stopped}</p>
        ) : (
          <Markdown text={text} labels={labels} />
        )}
        {message.fallback && <p className="mt-1 text-caption text-muted">{t.fallbackNote}</p>}
        {message.nudge && !message.nudge.pending && (
          <NudgeCard
            messageId={message.id}
            triggerId={message.nudge.id}
            lang={lang}
            choice={message.nudge.choice}
            onChoice={onChoice}
            text={message.nudge.wording?.lang === lang ? message.nudge.wording.text : undefined}
          />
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
