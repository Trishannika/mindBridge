"use client";

// components/Message.js
// User: right-aligned soft bubble. Bot: avatar + plain text, no bubble.
// The nudge card is a separate component placed below the bot text.
// Displayed text is masked with sanitize() (phone, email, long numbers).

import Logo from "./Logo.js";
import NudgeCard from "./NudgeCard.js";
import { sanitize } from "../lib/sanitizer.js";

export function UserMessage({ message, t }) {
  return (
    <li className="flex justify-end">
      <span className="sr-only">{t.you}: </span>
      <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-3xl bg-zinc-200/80 px-4 py-2.5 leading-relaxed text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100">
        {sanitize(message.text)}
      </div>
    </li>
  );
}

export function BotMessage({ message, lang, t, onChoice }) {
  return (
    <li className="flex gap-3">
      <Logo className="mt-0.5 h-7 w-7 shrink-0" />
      <div className="min-w-0 flex-1">
        <span className="sr-only">{t.bot}: </span>
        <p className="whitespace-pre-wrap break-words leading-relaxed">{sanitize(message.text)}</p>
        {message.fallback && (
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{t.fallbackNote}</p>
        )}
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
      <div className="flex items-center gap-1 py-2" role="status" aria-label={t.typing}>
        {[0, 150, 300].map((delay) => (
          <span
            key={delay}
            className="h-2 w-2 animate-bounce rounded-full bg-zinc-400 motion-reduce:animate-none dark:bg-zinc-500"
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </div>
    </li>
  );
}
