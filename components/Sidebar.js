"use client";

// components/Sidebar.js
// Logo + name, New chat, past chats (localStorage) grouped by date, then a
// bottom area with page links and a Settings popover (language, theme,
// statistics switch). The ?debug=1 panel shows at the bottom when enabled.

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChartColumn, CirclePlay, LifeBuoy, MessageSquare, ShieldCheck, SquarePen, Trash2, X } from "lucide-react";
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
    if (window.confirm(t.confirmDelete)) actions.deleteChat(id);
  }

  const groups = groupChats(s.chats);

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-12 shrink-0 items-center justify-between gap-2 px-3">
        <Link href="/" onClick={onClose} className="flex min-w-0 items-center gap-2 rounded-control">
          <Logo className="h-7 w-7 shrink-0" />
          <span className="truncate text-body font-semibold">{t.appName}</span>
        </Link>
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label={t.closeMenu}
          className="inline-flex h-8 w-8 items-center justify-center rounded-control text-muted hover:bg-hover hover:text-fg lg:hidden"
        >
          <X className="h-[18px] w-[18px]" aria-hidden />
        </button>
      </div>

      <div className="px-3 pb-2 pt-1">
        <button
          type="button"
          onClick={handleNewChat}
          className="flex h-9 w-full items-center gap-2 rounded-control border border-line bg-surface px-3 text-item font-medium shadow-sm hover:bg-hover"
        >
          <SquarePen className="h-4 w-4 text-accent" aria-hidden />
          {t.newChat}
        </button>
      </div>

      <nav aria-label={t.chats} className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
        {s.hydrated && s.chats.length === 0 && <p className="px-2.5 py-2 text-caption text-muted">{t.noChats}</p>}
        {groups.map((group) => (
          <section key={group.key} aria-labelledby={`group-${group.key}`} className="mt-3 first:mt-1">
            <h2 id={`group-${group.key}`} className="px-2.5 pb-1 text-caption font-medium text-muted">
              {t.groups[group.key]}
            </h2>
            <ul className="flex flex-col gap-0.5">
              {group.chats.map((chat) => {
                const active = chat.id === s.activeChatId && pathname === "/";
                const title = chatTitle(chat, t.untitled);
                return (
                  <li key={chat.id} className="group relative">
                    <button
                      type="button"
                      onClick={() => handleSelect(chat.id)}
                      aria-current={active ? "page" : undefined}
                      className={`${itemBase} pr-9 text-left ${active ? "bg-hover font-medium" : "hover:bg-hover"}`}
                    >
                      {active && (
                        <span aria-hidden className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-accent-gradient" />
                      )}
                      <MessageSquare className="h-4 w-4 shrink-0 text-muted" aria-hidden />
                      <span className="truncate">{title}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(chat.id)}
                      aria-label={`${t.deleteChat}: ${title}`}
                      className="absolute right-1 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-control text-muted hover:bg-line hover:text-fg focus-visible:opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </nav>

      <div className="shrink-0 border-t border-line p-2">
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
                    className={`${itemBase} ${active ? "bg-hover font-medium" : "text-fg hover:bg-hover"}`}
                  >
                    {active && (
                      <span aria-hidden className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-accent-gradient" />
                    )}
                    <Icon className={`h-4 w-4 shrink-0 ${active ? "text-accent" : "text-muted"}`} aria-hidden />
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
