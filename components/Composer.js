"use client";

// components/Composer.js
// One rounded container (the focus ring is on the container only), an
// auto-growing textarea up to 6 lines, and a 32px gradient send button.
// Enter sends, Shift+Enter adds a new line.
// IME composition (e.g. Bangla keyboards) is respected: Enter while composing does not send.

import { useRef, useState } from "react";
import { ArrowUp } from "lucide-react";

const MAX_HEIGHT = 6 * 24; // 6 lines of 15px text at line-height 1.6

export default function Composer({ onSend, disabled, t }) {
  const [value, setValue] = useState("");
  const ref = useRef(null);

  function resize() {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, MAX_HEIGHT)}px`;
  }

  function submit() {
    const text = value.trim();
    if (!text || disabled) return;
    onSend(text);
    setValue("");
    requestAnimationFrame(resize);
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  }

  const empty = value.trim() === "";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="flex items-end gap-2 rounded-bubble border border-line bg-surface py-2 pl-4 pr-2 shadow-sm transition-shadow focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/25"
    >
      <textarea
        ref={ref}
        rows={1}
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          resize();
        }}
        onKeyDown={handleKeyDown}
        placeholder={t.placeholder}
        aria-label={t.placeholder}
        className="max-h-[144px] min-h-6 flex-1 resize-none border-0 bg-transparent py-1 text-body leading-6 text-fg shadow-none outline-none ring-0 placeholder:text-muted focus:outline-none focus:ring-0 focus-visible:outline-none"
      />
      <button
        type="submit"
        disabled={empty || disabled}
        aria-label={t.send}
        className="mb-px inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-gradient text-white shadow-sm transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-35"
      >
        <ArrowUp className="h-4 w-4" strokeWidth={2.5} aria-hidden />
      </button>
    </form>
  );
}
