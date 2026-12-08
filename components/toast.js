"use client";

// components/toast.js
// Tiny toast store: toast("copied") shows UI[lang].toast.copied for 2.5 s.
// <Toaster /> (in AppShell) renders them in a polite live region.

import { useSyncExternalStore } from "react";
import { UI } from "./uiText.js";
import { useAppState } from "./appStore.js";

let items = [];
const listeners = new Set();
let nextId = 1;

function emit() {
  listeners.forEach((l) => l());
}

/** @param {"copied" | "deleted" | "renamed" | "stopped" | "cleared" | "feedbackSaved" | "feedbackRemoved" | "pinned" | "unpinned" | "exported" | "checkInCleared" | "demoReset" | "saved" | "accountDeleted"} key */
export function toast(key) {
  const id = nextId++;
  items = [...items.filter((t) => t.key !== key), { id, key }].slice(-3);
  emit();
  setTimeout(() => {
    items = items.filter((t) => t.id !== id);
    emit();
  }, 2500);
}

const EMPTY = [];

export function Toaster() {
  const list = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => items,
    () => EMPTY,
  );
  const { lang } = useAppState();
  const t = UI[lang];
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-20 z-[80] flex flex-col items-center gap-2 px-4"
    >
      {list.map((item) => (
        <div
          key={item.id}
          className="animate-pop-in rounded-full bg-toast px-4 py-2 text-item text-toast-fg shadow-lg"
        >
          {t.toast[item.key] ?? item.key}
        </div>
      ))}
    </div>
  );
}
