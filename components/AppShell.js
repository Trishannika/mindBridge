"use client";

// components/AppShell.js
// Layout: 260px sidebar (static and collapsible on desktop, slide-in drawer on
// mobile) + a slim 48px top bar + the page content.
// Also keeps <html> in step with the chosen theme and language.

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { PanelLeft } from "lucide-react";
import Sidebar from "./Sidebar.js";
import { UI } from "./uiText.js";
import { actions, chatTitle, useAppState } from "./appStore.js";

const DESKTOP = "(min-width: 1024px)";

function subscribeDesktop(callback) {
  const mq = window.matchMedia(DESKTOP);
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}
const isDesktopNow = () => window.matchMedia(DESKTOP).matches;

export default function AppShell({ children }) {
  const s = useAppState();
  const t = UI[s.lang];
  const [open, setOpen] = useState(false); // mobile drawer
  const closeRef = useRef(null);
  const toggleRef = useRef(null);
  const pathname = usePathname();
  const isDesktop = useSyncExternalStore(subscribeDesktop, isDesktopNow, () => true);

  useEffect(() => {
    if (!s.hydrated) return;
    document.documentElement.classList.toggle("dark", s.theme === "dark");
    document.documentElement.lang = s.lang;
  }, [s.hydrated, s.theme, s.lang]);

  // Follow OS theme changes while the preference is "system".
  useEffect(() => {
    if (!s.hydrated || s.themePref !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => actions.syncSystemTheme();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [s.hydrated, s.themePref]);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    function onKey(e) {
      if (e.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function close() {
    if (open) {
      setOpen(false);
      toggleRef.current?.focus();
    }
  }

  function toggleSidebar() {
    if (isDesktopNow()) actions.toggleSidebarCollapsed();
    else setOpen(true);
  }

  const activeChat = s.chats.find((c) => c.id === s.activeChatId);
  const pageKey = pathname.replace(/^\//, "");
  const title =
    pathname === "/" ? (activeChat ? chatTitle(activeChat, t.untitled) : t.newChat) : (t.nav[pageKey] ?? t.appName);
  const sidebarExpanded = isDesktop ? !s.sidebarCollapsed : open;

  return (
    <div className="flex h-dvh overflow-hidden bg-app text-fg">
      {open && (
        <div
          aria-hidden="true"
          onClick={close}
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
        />
      )}

      <aside
        id="sidebar"
        aria-label={t.appName}
        className={`fixed inset-y-0 left-0 z-40 w-[260px] shrink-0 border-r border-line bg-sidebar transition-[transform,visibility] duration-200 motion-reduce:transition-none lg:static lg:z-auto lg:translate-x-0 ${
          open ? "visible translate-x-0" : "invisible -translate-x-full"
        } ${s.sidebarCollapsed ? "lg:hidden" : "lg:visible"}`}
      >
        <Sidebar onClose={close} closeButtonRef={closeRef} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-12 shrink-0 items-center gap-2 border-b border-line bg-app px-2 sm:px-3">
          <button
            ref={toggleRef}
            type="button"
            onClick={toggleSidebar}
            aria-label={t.toggleSidebar}
            aria-controls="sidebar"
            aria-expanded={sidebarExpanded}
            className="inline-flex h-8 w-8 items-center justify-center rounded-control text-muted hover:bg-hover hover:text-fg"
          >
            <PanelLeft className="h-[18px] w-[18px]" aria-hidden />
          </button>
          <p className="min-w-0 flex-1 truncate text-item font-medium">{s.hydrated ? title : ""}</p>
        </header>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
