"use client";

// components/Message.js
// User: right-aligned bubble (max 80%). Bot: 28px logo + markdown text, no bubble,
// with a hover "copy" action. The nudge card is a separate component placed
// below the bot text (never part of the reply).
// Displayed text is masked with sanitize() (phone, email, long numbers).

import { Check, Copy } from "lucide-react";
import Logo from "./Logo.js";
import Markdown from "./Markdown.js";
import NudgeCard from "./NudgeCard.js";
import { useCopy } from "./useCopy.js";
import { sanitize } from "../lib/sanitizer.js";

export function UserMessage({ message, t }) {
  return (
    <li className="flex justify-end">
      <span className="sr-only">{t.you}: </span>
      <div className="max-w-[80%] whitespace-pre-wrap break-words rounded-bubble bg-bubble px-4 py-2.5 text-body">
        {sanitize(message.text)}
      </div>
    </li>
  );
}

export function BotMessage({ message, lang, t, onChoice }) {
  const { copied, copy } = useCopy();
  const text = sanitize(message.text);
  const labels = { code: t.code, copy: t.copy, copyCode: t.copyCode, copied: t.copied };

  return (
    <li className="group flex gap-3">
      <Logo className="mt-0.5 h-7 w-7 shrink-0" />
      <div className="min-w-0 flex-1">
        <span className="sr-only">{t.bot}: </span>
        <Markdown text={text} labels={labels} />
        {message.fallback && <p className="mt-1 text-caption text-muted">{t.fallbackNote}</p>}
        <div className="mt-1 flex h-7 items-center">
          <button
            type="button"
            onClick={() => copy(text)}
            aria-label={copied ? t.copied : t.copyReply}
            title={copied ? t.copied : t.copyReply}
            className="inline-flex h-7 w-7 items-center justify-center rounded-control text-muted transition-opacity hover:bg-hover hover:text-fg focus-visible:opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100"
          >
            {copied ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
          </button>
          <span role="status" className="sr-only">{copied ? t.copied : ""}</span>
        </div>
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
      </div>
    </li>
  );
}

export function TypingIndicator({ t }) {
  return (
    <li className="flex gap-3">
      <Logo className="mt-0.5 h-7 w-7 shrink-0" />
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
