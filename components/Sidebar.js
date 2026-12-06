"use client";

// components/Sidebar.js
// Logo + name, New chat, past chats (localStorage), page links,
// BN/EN switch, light/dark toggle, opt-in statistics switch, and the ?debug=1 panel.

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Logo from "./Logo.js";
import DebugPanel from "./DebugPanel.js";
import { UI } from "./uiText.js";
import { actions, chatTitle, useAppState } from "./appStore.js";
import { deleteMyEvents } from "../lib/telemetry.js";
import { ChatIcon, CloseIcon, MoonIcon, PlusIcon, SunIcon, TrashIcon } from "./icons.js";

const NAV = ["demo", "support", "privacy", "insights"];

export default function Sidebar({ onClose, closeButtonRef }) {
  const s = useAppState();
  const t = UI[s.lang];
  const pathname = usePathname();
  const router = useRouter();
  const [deleteStatus, setDeleteStatus] = useState(null); // null | "busy" | "failed" | number

  function goToChat() {
    if (pathname !== "/") router.push("/");
    onClose();
  }

  function handleNewChat() {
    actions.newChat();
    goToChat();
  }

  function handleSelect(id) {
    actions.selectChat(id);
    goToChat();
  }

  function handleDelete(id) {
    if (window.confirm(t.confirmDelete)) actions.deleteChat(id);
  }

  async function handleDeleteShared() {
    setDeleteStatus("busy");
    const n = await deleteMyEvents();
    setDeleteStatus(n === null ? "failed" : n);
  }

  return (
    <div className="flex h-full flex-col gap-4 p-3">
      <div className="flex items-center justify-between gap-2 px-1 pt-1">
        <Link href="/" onClick={onClose} className="flex min-w-0 items-center gap-2.5 rounded-lg">
          <Logo className="h-9 w-9 shrink-0" />
          <span className="min-w-0">
            <span className="block truncate font-semibold leading-tight">{t.appName}</span>
            <span className="block truncate text-xs text-zinc-600 dark:text-zinc-400">{t.tagline}</span>
          </span>
        </Link>
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label={t.closeMenu}
          className="rounded-lg p-2 text-zinc-600 hover:bg-zinc-200 lg:hidden dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          <CloseIcon />
        </button>
      </div>

      <button
        type="button"
        onClick={handleNewChat}
        className="flex items-center gap-2 rounded-xl border border-zinc-300 bg-white px-3 py-2.5 font-medium shadow-sm hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800"
      >
        <PlusIcon className="h-5 w-5 text-teal-700 dark:text-teal-400" />
        {t.newChat}
      </button>

      <nav aria-label={t.chats} className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
        <h2 className="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-zinc-600 dark:text-zinc-400">
          {t.chats}
        </h2>
        {s.hydrated && s.chats.length === 0 && (
          <p className="px-2 py-1 text-sm text-zinc-600 dark:text-zinc-400">{t.noChats}</p>
        )}
        <ul className="flex flex-col gap-0.5">
          {s.chats.map((chat) => {
            const active = chat.id === s.activeChatId && pathname === "/";
            return (
              <li key={chat.id} className="group relative">
                <button
                  type="button"
                  onClick={() => handleSelect(chat.id)}
                  aria-current={active ? "page" : undefined}
                  className={`flex w-full items-center gap-2 rounded-lg py-2 pl-2 pr-10 text-left text-sm ${
                    active
                      ? "bg-zinc-200 font-medium dark:bg-zinc-800"
                      : "hover:bg-zinc-200/70 dark:hover:bg-zinc-800/70"
                  }`}
                >
                  <ChatIcon className="h-4 w-4 shrink-0 text-zinc-500 dark:text-zinc-400" />
                  <span className="truncate">{chatTitle(chat, t.untitled)}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(chat.id)}
                  aria-label={`${t.deleteChat}: ${chatTitle(chat, t.untitled)}`}
                  className="absolute right-1 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-zinc-500 hover:bg-zinc-300 hover:text-zinc-900 focus-visible:opacity-100 lg:opacity-0 lg:group-hover:opacity-100 dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-zinc-100"
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <nav aria-label={t.pages} className="border-t border-zinc-200 pt-3 dark:border-zinc-800">
        <ul className="grid grid-cols-2 gap-1">
          {NAV.map((key) => {
            const href = `/${key}`;
            const active = pathname === href;
            return (
              <li key={key}>
                <Link
                  href={href}
                  onClick={onClose}
                  aria-current={active ? "page" : undefined}
                  className={`block rounded-lg px-2 py-1.5 text-sm ${
                    active
                      ? "bg-teal-100 font-medium text-teal-900 dark:bg-teal-900/50 dark:text-teal-100"
                      : "text-zinc-700 hover:bg-zinc-200/70 dark:text-zinc-300 dark:hover:bg-zinc-800/70"
                  }`}
                >
                  {t.nav[key]}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="flex items-center justify-between gap-2 border-t border-zinc-200 pt-3 dark:border-zinc-800">
        <div
          role="group"
          aria-label={t.language}
          className="flex rounded-full border border-zinc-300 p-0.5 text-sm dark:border-zinc-700"
        >
          {[
            ["bn", "বাংলা"],
            ["en", "English"],
          ].map(([code, label]) => (
            <button
              key={code}
              type="button"
              lang={code}
              onClick={() => actions.setLang(code)}
              aria-pressed={s.lang === code}
              className={`rounded-full px-3 py-1 ${
                s.lang === code
                  ? "bg-teal-700 text-white dark:bg-teal-500 dark:text-zinc-950"
                  : "text-zinc-700 hover:bg-zinc-200 dark:text-zinc-300 dark:hover:bg-zinc-800"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => actions.setTheme(s.theme === "dark" ? "light" : "dark")}
          aria-label={s.theme === "dark" ? t.toLight : t.toDark}
          title={s.theme === "dark" ? t.toLight : t.toDark}
          className="rounded-full border border-zinc-300 p-2 text-zinc-700 hover:bg-zinc-200 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          {s.theme === "dark" ? <SunIcon /> : <MoonIcon />}
        </button>
      </div>

      <div className="border-t border-zinc-200 px-1 pt-3 dark:border-zinc-800">
        <div className="flex items-start justify-between gap-3">
          <label htmlFor="share-stats" className="text-sm leading-snug">
            {t.shareStats}
          </label>
          <button
            id="share-stats"
            type="button"
            role="switch"
            aria-checked={s.shareStats}
            aria-describedby="share-stats-hint"
            onClick={() => actions.setShareStats(!s.shareStats)}
            className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
              s.shareStats ? "bg-teal-700 dark:bg-teal-500" : "bg-zinc-300 dark:bg-zinc-700"
            }`}
          >
            <span
              aria-hidden="true"
              className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                s.shareStats ? "translate-x-4" : "translate-x-0.5"
              }`}
            />
          </button>
        </div>
        <p id="share-stats-hint" className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
          {t.shareStatsHint}
        </p>
        <button
          type="button"
          onClick={handleDeleteShared}
          disabled={deleteStatus === "busy"}
          className="mt-1 text-xs text-zinc-600 underline underline-offset-2 hover:text-zinc-900 disabled:opacity-60 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          {t.deleteShared}
        </button>
        <p role="status" className="text-xs text-zinc-600 dark:text-zinc-400">
          {deleteStatus === "failed"
            ? t.deleteFailed
            : typeof deleteStatus === "number"
              ? t.deletedShared(deleteStatus)
              : ""}
        </p>
      </div>

      {s.debug && <DebugPanel />}
    </div>
  );
}
