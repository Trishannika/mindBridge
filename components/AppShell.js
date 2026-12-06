"use client";

// components/AppShell.js
// Sidebar (static on desktop, slide-in drawer on mobile) + page content.
// Also keeps <html> in step with the chosen theme and language.

import { useEffect, useRef, useState } from "react";
import Logo from "./Logo.js";
import Sidebar from "./Sidebar.js";
import { UI } from "./uiText.js";
import { actions, useAppState } from "./appStore.js";
import { MenuIcon, PlusIcon } from "./icons.js";
import { usePathname, useRouter } from "next/navigation";

export default function AppShell({ children }) {
  const s = useAppState();
  const t = UI[s.lang];
  const [open, setOpen] = useState(false);
  const closeRef = useRef(null);
  const menuRef = useRef(null);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!s.hydrated) return;
    document.documentElement.classList.toggle("dark", s.theme === "dark");
    document.documentElement.lang = s.lang;
  }, [s.hydrated, s.theme, s.lang]);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    function onKey(e) {
      if (e.key === "Escape") {
        setOpen(false);
        menuRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function close() {
    if (open) {
      setOpen(false);
      menuRef.current?.focus();
    }
  }

  function handleNewChat() {
    actions.newChat();
    if (pathname !== "/") router.push("/");
  }

  return (
    <div className="flex h-dvh overflow-hidden">
      {open && (
        <div
          aria-hidden="true"
          onClick={close}
          className="fixed inset-0 z-30 bg-zinc-950/40 backdrop-blur-[1px] lg:hidden"
        />
      )}

      <aside
        id="sidebar"
        aria-label={t.appName}
        className={`fixed inset-y-0 left-0 z-40 w-72 border-r border-zinc-200 bg-zinc-100 transition-[transform,visibility] duration-200 dark:border-zinc-800 dark:bg-zinc-900 lg:visible lg:static lg:translate-x-0 ${
          open ? "visible translate-x-0" : "invisible -translate-x-full"
        }`}
      >
        <Sidebar onClose={close} closeButtonRef={closeRef} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-2 border-b border-zinc-200 px-3 py-2 lg:hidden dark:border-zinc-800">
          <button
            ref={menuRef}
            type="button"
            onClick={() => setOpen(true)}
            aria-label={t.openMenu}
            aria-expanded={open}
            aria-controls="sidebar"
            className="rounded-lg p-2 hover:bg-zinc-200 dark:hover:bg-zinc-800"
          >
            <MenuIcon />
          </button>
          <Logo className="h-7 w-7" />
          <span className="flex-1 truncate font-semibold">{t.appName}</span>
          <button
            type="button"
            onClick={handleNewChat}
            aria-label={t.newChat}
            className="rounded-lg p-2 hover:bg-zinc-200 dark:hover:bg-zinc-800"
          >
            <PlusIcon />
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
