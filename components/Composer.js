"use client";

// components/Composer.js
// Rounded, auto-growing textarea. Enter sends, Shift+Enter adds a new line.
// IME composition (e.g. Bangla keyboards) is respected: Enter while composing does not send.

import { useRef, useState } from "react";
import { SendIcon } from "./icons.js";

const MAX_HEIGHT = 200; // px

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
      className="flex items-end gap-2 rounded-3xl border border-zinc-300 bg-white p-2 pl-4 shadow-sm focus-within:border-teal-600 dark:border-zinc-700 dark:bg-zinc-900 dark:focus-within:border-teal-400"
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
        className="max-h-[200px] flex-1 resize-none bg-transparent py-2 leading-relaxed placeholder:text-zinc-500 focus-visible:outline-none dark:placeholder:text-zinc-400"
      />
      <button
        type="submit"
        disabled={empty || disabled}
        aria-label={t.send}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-700 text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-600 dark:bg-teal-500 dark:text-zinc-950 dark:hover:bg-teal-400 dark:disabled:bg-zinc-700 dark:disabled:text-zinc-400"
      >
        <SendIcon />
      </button>
    </form>
  );
}
