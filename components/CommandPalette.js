"use client";

// components/CommandPalette.js
// Ctrl+K: search chats by title and message text. Local only (localStorage
// chats in memory), no network. Arrow keys move, Enter opens, Esc closes.
// Also the "?" keyboard shortcuts dialog.

import { useEffect, useId, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { MessageSquare, Search } from "lucide-react";
import Modal, { modalButton } from "./Modal.js";
import { actions, chatTitle, useAppState } from "./appStore.js";
import { UI } from "./uiText.js";
import { searchChats } from "../lib/chatTools.js";
import { sanitize } from "../lib/sanitizer.js";

export function CommandPalette({ onClose }) {
  const s = useAppState();
  const t = UI[s.lang];
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const listId = useId();
  const listRef = useRef(null);

  const saved = s.chats.filter((c) => !c.temporary);
  const results = searchChats(saved, query, (c) => chatTitle(c, t.untitled), sanitize).slice(0, 30);
  const current = Math.min(index, Math.max(0, results.length - 1));

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${current}"]`)?.scrollIntoView({ block: "nearest" });
  }, [current]);

  function open(chat) {
    actions.selectChat(chat.id);
    if (pathname !== "/") router.push("/");
    onClose();
  }

  return (
    <Modal title={t.paletteTitle} onClose={onClose} wide>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
        <input
          autoFocus
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={results.length ? `${listId}-${current}` : undefined}
          aria-label={t.palettePlaceholder}
          placeholder={t.palettePlaceholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIndex(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setIndex((current + 1) % Math.max(1, results.length));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setIndex((current - 1 + results.length) % Math.max(1, results.length));
            } else if (e.key === "Enter" && results[current]) {
              e.preventDefault();
              open(results[current].chat);
            }
          }}
          className="h-10 w-full rounded-control border border-line bg-surface pl-9 pr-3 text-item placeholder:text-muted focus:border-accent/50 focus:outline-none focus:ring-2 focus:ring-ring focus-visible:outline-none"
        />
      </div>
      <ul ref={listRef} id={listId} role="listbox" aria-label={t.paletteTitle} className="mt-2 max-h-[50vh] overflow-y-auto">
        {results.length === 0 && <li className="px-3 py-6 text-center text-item text-muted">{t.paletteEmpty}</li>}
        {results.map((r, i) => (
          <li
            key={r.chat.id}
            id={`${listId}-${i}`}
            data-index={i}
            role="option"
            aria-selected={i === current}
            onMouseMove={() => setIndex(i)}
            onClick={() => open(r.chat)}
            className={`flex cursor-pointer items-start gap-2.5 rounded-control px-3 py-2 ${i === current ? "bg-subtle" : ""}`}
          >
            <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-muted" strokeWidth={1.75} aria-hidden />
            <span className="min-w-0">
              <span className="block truncate text-item font-medium">{r.title}</span>
              {r.snippet && <span className="block truncate text-caption text-muted">{r.snippet}</span>}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-caption text-muted">{t.paletteHint}</p>
    </Modal>
  );
}

export function ShortcutsDialog({ onClose }) {
  const s = useAppState();
  const t = UI[s.lang];
  return (
    <Modal
      title={t.shortcutsTitle}
      onClose={onClose}
      actions={
        <button type="button" className={modalButton.secondary} onClick={onClose}>
          {t.close}
        </button>
      }
    >
      <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2">
        {t.shortcuts.map(([keys, label]) => (
          <div key={keys} className="contents">
            <dt>
              <kbd className="inline-flex h-6 items-center rounded-[6px] border border-line bg-subtle px-1.5 font-mono text-caption text-fg">
                {keys}
              </kbd>
            </dt>
            <dd className="text-item">{label}</dd>
          </div>
        ))}
      </dl>
    </Modal>
  );
}
