"use client";

// components/Sidebar.js
// Logo + "MindBridge" wordmark and collapse button, New chat, search, past chats (localStorage) grouped by date
// (inline rename, delete with confirm), then a
// bottom area with page links and a Settings popover (language, theme,
// statistics switch). The ?debug=1 panel shows at the bottom when enabled.

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChartColumn, CirclePlay, LifeBuoy, PanelLeftClose, Pencil, Plus, Search, ShieldCheck, Trash2, X } from "lucide-react";
import { toast } from "./toast.js";
import Logo from "./Logo.js";
import DebugPanel from "./DebugPanel.js";
import SettingsPopover from "./SettingsPopover.js";
import { UI } from "./uiText.js";
import { actions, chatTitle, useAppState } from "./appStore.js";
import { groupChats } from "./chatGroups.js";

const NAV = [
  { key: "demo", Icon: CirclePlay },
  { key: "support", Icon: LifeBuoy },
  { key: "privacy", Icon: ShieldCheck },
  { key: "insights", Icon: ChartColumn },
];

const itemBase =
  "relative flex h-9 w-full items-center gap-2.5 rounded-control px-2.5 text-item transition-colors";

const iconButton =
  "inline-flex h-8 w-8 items-center justify-center rounded-control text-muted transition-colors hover:bg-hover hover:text-fg";

const rowAction =
  "inline-flex h-7 w-7 items-center justify-center rounded-control text-muted transition-colors hover:bg-line hover:text-fg focus-visible:opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100";

export default function Sidebar({ onClose, closeButtonRef }) {
  const s = useAppState();
  const t = UI[s.lang];
  const pathname = usePathname();
  const router = useRouter();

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
  const groups = groupChats(visible);

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-[52px] shrink-0 items-center justify-between gap-2 pl-4 pr-2">
        <Link href="/" onClick={onClose} className="flex min-w-0 items-center rounded-control" aria-label={t.appName}>
          <Logo size={26} withWordmark />
        </Link>
        {/* Desktop: collapse the sidebar. Mobile: close the drawer. */}
        <button
          type="button"
          onClick={() => actions.toggleSidebarCollapsed()}
          aria-label={t.toggleSidebar}
          title={t.toggleSidebar}
          className={`${iconButton} hidden lg:inline-flex`}
        >
          <PanelLeftClose className="h-4 w-4" aria-hidden />
        </button>
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label={t.closeMenu}
          className={`${iconButton} lg:hidden`}
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>

      <div className="flex flex-col gap-2 px-3 pb-3 pt-1">
        <button
          type="button"
          onClick={handleNewChat}
          className="flex h-9 w-full items-center gap-2 rounded-control border border-line bg-subtle px-3 text-item font-medium text-fg transition-colors hover:bg-hover"
        >
          <Plus className="h-4 w-4 text-muted" strokeWidth={2} aria-hidden />
          {t.newChat}
        </button>
        {saved.length > 0 && (
          <label className="relative block">
            <span className="sr-only">{t.searchChats}</span>
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchChats}
              className="h-8 w-full rounded-control border border-line bg-surface pl-8 pr-2 text-label text-fg placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring focus-visible:outline-none"
            />
          </label>
        )}
      </div>

      <nav aria-label={t.chats} className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
        {s.hydrated && saved.length === 0 && <p className="px-2.5 py-2 text-label text-muted">{t.noChats}</p>}
        {q && visible.length === 0 && <p className="px-2.5 py-2 text-label text-muted">{t.noMatches}</p>}
        {groups.map((group) => (
          <section key={group.key} aria-labelledby={`group-${group.key}`} className="mt-4 first:mt-0">
            <h2 id={`group-${group.key}`} className="px-2.5 pb-1 text-label font-medium tracking-normal text-muted">
              {t.groups[group.key]}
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
                        className="h-9 w-full rounded-control border border-accent bg-surface px-2.5 text-item focus:outline-none focus:ring-2 focus:ring-ring focus-visible:outline-none"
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
                      className={`${itemBase} pr-16 text-left lg:pr-2 lg:group-hover:pr-16 lg:group-focus-within:pr-16 ${
                        active ? "bg-hover font-medium text-fg" : "text-fg/90 hover:bg-hover"
                      }`}
                    >
                      {active && (
                        <span aria-hidden className="absolute inset-y-2 left-0 w-[2px] rounded-full bg-accent-gradient" />
                      )}
                      <span className="truncate">{title}</span>
                    </button>
                    <span className="absolute right-1 top-1/2 flex -translate-y-1/2">
                      <button
                        type="button"
                        onClick={() => setEditing({ id: chat.id, draft: title })}
                        aria-label={`${t.renameChat}: ${title}`}
                        title={t.renameChat}
                        className={rowAction}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(chat.id)}
                        aria-label={`${t.deleteChat}: ${title}`}
                        title={t.deleteChat}
                        className={rowAction}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden />
                      </button>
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
                    className={`${itemBase} ${active ? "bg-hover font-medium text-fg" : "text-fg/90 hover:bg-hover"}`}
                  >
                    {active && (
                      <span aria-hidden className="absolute inset-y-2 left-0 w-[2px] rounded-full bg-accent-gradient" />
                    )}
                    <Icon className={`h-4 w-4 shrink-0 ${active ? "text-accent" : "text-muted"}`} strokeWidth={1.75} aria-hidden />
                    {t.nav[key]}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <SettingsPopover itemClass={itemBase} />
        {s.debug && (
          <div className="mt-2">
            <DebugPanel />
          </div>
        )}
      </div>
    </div>
  );
}
