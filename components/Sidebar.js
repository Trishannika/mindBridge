"use client";

// components/Sidebar.js
// Logo + "MindVero" wordmark and collapse button, New chat, search, past chats (localStorage) grouped by date
// with a "..." menu per chat (Rename, Pin, Export, Delete with confirm) and a
// "Pinned" group above Today, then a
// bottom area with page links and the Settings item, which opens the Settings
// dialog (components/SettingsDialog.js). The ?debug=1 panel shows at the bottom
// when enabled.

import { Skeleton } from "./Skeleton.js";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Download,
  Ellipsis,
  Info,
  LifeBuoy,
  LogIn,
  LogOut,
  Repeat,
  PanelLeftClose,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { downloadChatMarkdown } from "./exportChat.js";
import { splitPinned } from "../lib/chatTools.js";
import { toast } from "./toast.js";
import Logo from "./Logo.js";
import DebugPanel from "./DebugPanel.js";
import SettingsDialog from "./SettingsDialog.js";
import { logOut } from "./session.js";
import { UI } from "./uiText.js";
import { actions, chatTitle, useAppState } from "./appStore.js";
import { groupChats } from "./chatGroups.js";
import { personas } from "../data/personas.js";

// Public demo mode (not a secret, inlined at build time).


/** Who is signed in: the email, or "Demo: Trisha". */
function AccountBox({ account, lang, t }) {
  const router = useRouter();
  /** Logs out. The chats stay in this browser (under this account's key). */
  const logout = () => logOut(router);
  if (account === undefined)
    return (
      <div className="flex h-9 flex-col justify-center gap-1.5 px-2.5" aria-hidden>
        <Skeleton className="h-2.5 w-16" />
        <Skeleton className="h-3 w-28" />
      </div>
    );
  if (account === null) {
    return (
      <Link href="/login" className={`${itemBase} text-fg/90 hover:bg-hover`}>
        <LogIn className={`${icon} text-muted`} strokeWidth={1.75} aria-hidden />
        {t.account.login}
      </Link>
    );
  }
  const persona = account.kind === "demo" ? personas.find((p) => p.id === account.personaId) : null;
  const label = persona ? t.account.demoAs(persona.name[lang]) : account.email;
  return (
    <div className="flex flex-wrap items-center gap-1 px-2.5 py-1">
      {/* Demo sessions: the name on its own row, "Switch persona" and "Log out" below. */}
      <span className={`min-w-0 flex-1 ${account.kind === "demo" ? "basis-full" : ""}`}>
        <span className="block text-caption text-muted">{t.account.signedInAs}</span>
        <span className="block truncate text-label font-medium" title={label}>
          {label}
        </span>
      </span>
      {account.kind === "demo" && (
        // Opens /login WITHOUT logging out: choosing another persona there
        // replaces the session (components/AuthPage.js).
        <Link
          href="/login"
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-control px-2 text-label font-medium text-muted transition-colors hover:bg-hover hover:text-fg"
        >
          <Repeat className={icon} strokeWidth={1.75} aria-hidden />
          {t.account.switchPersona}
        </Link>
      )}
      <button
        type="button"
        onClick={logout}
        className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-control px-2 text-label font-medium text-muted transition-colors hover:bg-hover hover:text-fg"
      >
        <LogOut className={icon} strokeWidth={1.75} aria-hidden />
        {t.account.logout}
      </button>
    </div>
  );
}

const NAV = [
  { key: "welcome", Icon: Info },
  { key: "support", Icon: LifeBuoy },
  { key: "privacy", Icon: ShieldCheck },
];

const itemBase =
  "relative flex h-9 w-full items-center gap-2.5 rounded-control px-2.5 text-item transition-colors active:bg-surface-3";

// Selected row: teal-soft background with a teal indicator on the left.
const itemActive = "bg-accent-soft font-medium text-fg";
const itemIdle = "text-fg/90 hover:bg-hover";
const indicator = "absolute inset-y-2 left-0 w-[3px] rounded-full bg-accent";

const iconButton =
  "inline-flex h-9 w-9 items-center justify-center rounded-control text-muted transition-colors hover:bg-hover hover:text-fg active:bg-surface-3";

const rowAction =
  "inline-flex h-7 w-7 items-center justify-center rounded-control text-muted transition-colors hover:bg-surface-3 hover:text-fg focus-visible:opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100";

const icon = "h-[18px] w-[18px] shrink-0";

/** "..." menu of one chat. Fixed position, so the scrolling list never clips it. */
function ChatMenu({ title, pinned, t, onRename, onPin, onExport, onDelete }) {
  const [pos, setPos] = useState(null); // null = closed
  const buttonRef = useRef(null);
  const menuRef = useRef(null);

  function open() {
    const r = buttonRef.current.getBoundingClientRect();
    const height = 176;
    const top = r.bottom + 4 + height > window.innerHeight ? r.top - 4 - height : r.bottom + 4;
    setPos({ top: Math.max(8, top), left: Math.max(8, r.right - 200) });
  }

  function close(focusButton = true) {
    setPos(null);
    if (focusButton) buttonRef.current?.focus();
  }

  useEffect(() => {
    if (!pos) return;
    menuRef.current?.querySelector("button")?.focus();
    function onKey(e) {
      if (e.key === "Escape") {
        e.stopPropagation();
        close();
      } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const items = [...(menuRef.current?.querySelectorAll("button") ?? [])];
        const i = items.indexOf(document.activeElement);
        items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
      }
    }
    function onPointer(e) {
      if (!menuRef.current?.contains(e.target) && !buttonRef.current?.contains(e.target)) close(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointer);
    window.addEventListener("resize", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointer);
      window.removeEventListener("resize", onPointer);
    };
  }, [pos]);

  const item =
    "flex h-9 w-full items-center gap-2.5 rounded-control px-2.5 text-left text-item text-fg transition-colors hover:bg-hover focus:bg-hover focus:outline-none active:bg-surface-3";
  const run = (fn) => () => {
    close(false);
    fn();
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => (pos ? close() : open())}
        aria-label={t.chatOptions(title)}
        aria-haspopup="menu"
        aria-expanded={pos !== null}
        className={`${rowAction} ${pos ? "lg:opacity-100" : ""}`}
      >
        <Ellipsis className="h-[18px] w-[18px]" aria-hidden />
      </button>
      {pos && (
        <div
          ref={menuRef}
          role="menu"
          aria-label={t.chatOptions(title)}
          style={{ top: pos.top, left: pos.left }}
          className="fixed z-50 w-[200px] animate-pop-in rounded-card border border-line bg-surface p-1 shadow-md"
        >
          <button type="button" role="menuitem" className={item} onClick={run(onRename)}>
            <Pencil className="h-[18px] w-[18px] text-muted" strokeWidth={1.75} aria-hidden />
            {t.rename}
          </button>
          <button type="button" role="menuitem" className={item} onClick={run(onPin)}>
            {pinned ? (
              <PinOff className="h-[18px] w-[18px] text-muted" strokeWidth={1.75} aria-hidden />
            ) : (
              <Pin className="h-[18px] w-[18px] text-muted" strokeWidth={1.75} aria-hidden />
            )}
            {pinned ? t.unpin : t.pin}
          </button>
          <button type="button" role="menuitem" className={item} onClick={run(onExport)}>
            <Download className="h-[18px] w-[18px] text-muted" strokeWidth={1.75} aria-hidden />
            {t.exportChat}
          </button>
          <div className="my-1 border-t border-line" role="separator" />
          <button
            type="button"
            role="menuitem"
            className={`${item} text-danger hover:bg-danger-soft focus:bg-danger-soft`}
            onClick={run(onDelete)}
          >
            <Trash2 className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden />
            {t.deleteChat}
          </button>
        </div>
      )}
    </>
  );
}

export default function Sidebar({ onClose, closeButtonRef }) {
  const s = useAppState();
  const t = UI[s.lang];
  const pathname = usePathname();
  const router = useRouter();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsButtonRef = useRef(null);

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
    if (window.confirm(t.confirmDelete)) {
      actions.deleteChat(id);
      toast("deleted");
    }
  }

  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(null); // { id, draft }

  function saveRename() {
    if (!editing) return;
    const chat = s.chats.find((c) => c.id === editing.id);
    const before = chat ? chatTitle(chat, t.untitled) : "";
    if (editing.draft.trim() && editing.draft.trim() !== before) {
      actions.renameChat(editing.id, editing.draft);
      toast("renamed");
    }
    setEditing(null);
  }

  // Temporary chats are never listed (they are not part of the history).
  const q = query.trim().toLowerCase();
  const saved = s.chats.filter((c) => !c.temporary);
  const visible = q ? saved.filter((c) => chatTitle(c, t.untitled).toLowerCase().includes(q)) : saved;
  // Pinned chats first ("Pinned" group above Today), then the date groups.
  const { pinned, others } = splitPinned(visible, s.pinnedChats);
  const groups = [...(pinned.length > 0 ? [{ key: "pinned", chats: pinned }] : []), ...groupChats(others)];
  const pinnedSet = new Set(s.pinnedChats);

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center justify-between gap-2 pl-4 pr-2">
        <Link href="/" onClick={onClose} className="flex shrink-0 items-center rounded-control" aria-label={t.appName}>
          <Logo variant="compact" size={32} lang={s.lang} />
        </Link>
        {/* Desktop: collapse the sidebar. Mobile: close the drawer. */}
        <button
          type="button"
          onClick={() => actions.toggleSidebarCollapsed()}
          aria-label={t.toggleSidebar}
          title={t.toggleSidebar}
          className={`${iconButton} hidden lg:inline-flex`}
        >
          <PanelLeftClose className={icon} strokeWidth={1.75} aria-hidden />
        </button>
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label={t.closeMenu}
          className={`${iconButton} lg:hidden`}
        >
          <X className={icon} strokeWidth={1.75} aria-hidden />
        </button>
      </div>

      <div className="flex flex-col gap-2 px-3 pb-3 pt-1">
        <button
          type="button"
          onClick={handleNewChat}
          className="flex h-10 w-full items-center gap-2 rounded-control bg-accent-soft px-3 text-item font-medium text-accent transition-colors hover:bg-surface-3 active:bg-surface-3"
        >
          <Plus className={icon} strokeWidth={2} aria-hidden />
          {t.newChat}
        </button>
        {saved.length > 0 && (
          <label className="relative block">
            <span className="sr-only">{t.searchChats}</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchChats}
              className="h-9 w-full rounded-control border border-line bg-app pl-9 pr-2 text-label text-fg transition-[border-color,box-shadow] placeholder:text-muted hover:border-line-strong focus:border-accent focus:shadow-glow focus:outline-none focus-visible:outline-none"
            />
          </label>
        )}
      </div>

      <nav aria-label={t.chats} className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
        {s.hydrated && saved.length === 0 && <p className="px-2.5 py-2 text-label text-muted">{t.noChats}</p>}
        {q && visible.length === 0 && <p className="px-2.5 py-2 text-label text-muted">{t.noMatches}</p>}
        {groups.map((group) => (
          <section key={group.key} aria-labelledby={`group-${group.key}`} className="mt-4 first:mt-0">
            <h2 id={`group-${group.key}`} className="section-label px-2.5 pb-1">
              {group.key === "pinned" ? t.pinned : t.groups[group.key]}
            </h2>
            <ul className="flex flex-col gap-0.5">
              {group.chats.map((chat) => {
                const active = chat.id === s.activeChatId && pathname === "/";
                const title = chatTitle(chat, t.untitled);
                if (editing?.id === chat.id) {
                  return (
                    <li key={chat.id}>
                      <input
                        autoFocus
                        aria-label={t.renameChat}
                        value={editing.draft}
                        maxLength={80}
                        onChange={(e) => setEditing({ id: chat.id, draft: e.target.value })}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") saveRename();
                          if (e.key === "Escape") {
                            e.stopPropagation();
                            setEditing(null);
                          }
                        }}
                        onBlur={saveRename}
                        className="h-9 w-full rounded-control border border-accent bg-surface px-2.5 text-item shadow-glow focus:outline-none focus-visible:outline-none"
                      />
                    </li>
                  );
                }
                return (
                  <li key={chat.id} className="group relative">
                    <button
                      type="button"
                      onClick={() => handleSelect(chat.id)}
                      aria-current={active ? "page" : undefined}
                      className={`${itemBase} pr-10 text-left lg:pr-2 lg:group-hover:pr-10 lg:group-focus-within:pr-10 ${active ? itemActive : itemIdle}`}
                    >
                      {active && <span aria-hidden className={indicator} />}
                      {chat.demo && (
                        <span className="shrink-0 rounded-full border border-line px-1.5 text-caption font-medium leading-5 text-muted">
                          {t.account.demoBadge}
                        </span>
                      )}
                      <span className="truncate">{title}</span>
                    </button>
                    <span className="absolute right-1 top-1/2 flex -translate-y-1/2">
                      <ChatMenu
                        title={title}
                        pinned={pinnedSet.has(chat.id)}
                        t={t}
                        onRename={() => setEditing({ id: chat.id, draft: title })}
                        onPin={() => {
                          const wasPinned = pinnedSet.has(chat.id);
                          actions.togglePin(chat.id);
                          toast(wasPinned ? "unpinned" : "pinned");
                        }}
                        onExport={() => downloadChatMarkdown(chat, s.lang)}
                        onDelete={() => handleDelete(chat.id)}
                      />
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </nav>

      <div className="shrink-0 border-t border-line px-2 py-2">
        <nav aria-label={t.pages}>
          <ul className="flex flex-col gap-0.5">
            {NAV.map(({ key, Icon }) => {
              const href = `/${key}`;
              const active = pathname === href;
              return (
                <li key={key}>
                  <Link
                    href={href}
                    onClick={onClose}
                    aria-current={active ? "page" : undefined}
                    className={`${itemBase} ${active ? itemActive : itemIdle}`}
                  >
                    {active && <span aria-hidden className={indicator} />}
                    <Icon className={`${icon} ${active ? "text-accent" : "text-muted"}`} strokeWidth={1.75} aria-hidden />
                    {t.nav[key]}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <button
          ref={settingsButtonRef}
          type="button"
          onClick={() => setSettingsOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={settingsOpen}
          className={`${itemBase} mt-0.5 ${settingsOpen ? itemActive : itemIdle}`}
        >
          {settingsOpen && <span aria-hidden className={indicator} />}
          <Settings className={`${icon} ${settingsOpen ? "text-accent" : "text-muted"}`} strokeWidth={1.75} aria-hidden />
          {t.settings}
        </button>
        {settingsOpen && (
          <SettingsDialog
            onClose={() => setSettingsOpen(false)}
            onNavigate={onClose}
            returnFocusRef={settingsButtonRef}
          />
        )}
        <div className="mt-1 border-t border-line pt-1">
          <AccountBox account={s.account} lang={s.lang} t={t} />
        </div>
        {s.debug && (
          <div className="mt-2">
            <DebugPanel />
          </div>
        )}
      </div>
    </div>
  );
}
