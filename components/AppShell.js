"use client";

// components/AppShell.js
// Layout: 264px sidebar (static and collapsible on desktop, slide-in drawer on
// mobile) + a 56px top bar (title, model chip; language toggle, Temporary chat
// and the red outlined "Urgent help" link to /support) + the page.
// Also keeps <html> in step with the chosen theme, language and text size,
// shows the first-visit notice and the toasts, and handles shortcuts:
// "/" focuses the chat input, Ctrl+Shift+O starts a new chat, Ctrl+K opens
// the chat search palette, "?" lists the shortcuts, Esc stops a reply.
// Reads the session once from /api/auth/me and switches to that session's own
// chat list (actions.setAccount). /login and /register are shown without the
// sidebar.

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { History, ListChecks, PanelLeft, TriangleAlert } from "lucide-react";
import Logo from "./Logo.js";
import ThemeToggle from "./ThemeToggle.js";
import GuidelinesPanel from "./GuidelinesPanel.js";
import { useAppConfig } from "./useAppConfig.js";
import Modal, { modalButton } from "./Modal.js";
import { Toaster } from "./toast.js";
import { CommandPalette, ShortcutsDialog } from "./CommandPalette.js";
import { stopActiveRequest } from "./requestControl.js";
import Sidebar from "./Sidebar.js";
import { UI } from "./uiText.js";
import { TEXT_SCALE, actions, chatTitle, useAppState } from "./appStore.js";

const DESKTOP = "(min-width: 1024px)";
export const AUTH_PAGES = ["/login", "/register"];
// Full-width pages without the sidebar (the Welcome / About page still knows who is signed in).
const BARE_PAGES = [...AUTH_PAGES, "/welcome"];

function subscribeDesktop(callback) {
  const mq = window.matchMedia(DESKTOP);
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}
const isDesktopNow = () => window.matchMedia(DESKTOP).matches;

/** EN / বাংলা segmented toggle (same setting as Settings > Language). */
function LanguageToggle({ lang, label }) {
  const option = (value, text) => (
    <button
      type="button"
      onClick={() => actions.setLang(value)}
      aria-pressed={lang === value}
      lang={value}
      className={`inline-flex h-7 min-w-9 items-center justify-center rounded-full px-2 text-label font-medium transition-colors ${
        lang === value ? "bg-accent-soft text-accent" : "text-muted hover:text-fg"
      }`}
    >
      {text}
    </button>
  );
  return (
    <div role="group" aria-label={label} className="hidden h-9 shrink-0 items-center gap-0.5 rounded-full border border-line p-0.5 sm:inline-flex">
      {option("en", "EN")}
      {option("bn", "বাং")}
    </div>
  );
}

export default function AppShell({ children }) {
  const s = useAppState();
  const t = UI[s.lang];
  const [open, setOpen] = useState(false); // mobile drawer
  const [dialog, setDialog] = useState(null); // null | "palette" | "shortcuts"
  const closeRef = useRef(null);
  const toggleRef = useRef(null);
  const pathname = usePathname();
  const router = useRouter();
  const isDesktop = useSyncExternalStore(subscribeDesktop, isDesktopNow, () => true);
  const config = useAppConfig();
  // The top bar gets its hairline border only once the content is scrolled.
  const [scrolled, setScrolled] = useState(false);
  const [scrollPath, setScrollPath] = useState(pathname);
  if (scrollPath !== pathname) {
    setScrollPath(pathname);
    setScrolled(false);
  }

  useEffect(() => {
    if (!s.hydrated) return;
    const root = document.documentElement;
    // Smooth theme switch (180ms colour fade), only when the theme really changes.
    const theme = s.theme === "light" ? "light" : "dark";
    const changing = root.getAttribute("data-theme") !== theme;
    if (changing && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      root.classList.add("theme-anim");
      window.setTimeout(() => root.classList.remove("theme-anim"), 220);
    }
    root.setAttribute("data-theme", theme);
    root.style.colorScheme = theme;
    document.documentElement.lang = s.lang;
    document.documentElement.style.setProperty("--ui-scale", String(TEXT_SCALE[s.textSize] ?? 1));
  }, [s.hydrated, s.theme, s.lang, s.textSize]);

  // Keyboard shortcuts.
  useEffect(() => {
    function focusInput() {
      document.getElementById("chat-input")?.focus();
    }
    function onKey(e) {
      const target = e.target;
      const typing =
        target instanceof HTMLElement &&
        (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setDialog((d) => (d === "palette" ? null : "palette"));
      } else if (e.key === "?" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setDialog("shortcuts");
      } else if (e.key === "Escape" && !e.defaultPrevented) {
        // Dialogs and menus handle Esc themselves (and stop it before here).
        stopActiveRequest();
      } else if (e.key === "/" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (!document.getElementById("chat-input")) return;
        e.preventDefault();
        focusInput();
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "o") {
        e.preventDefault();
        actions.newChat();
        if (pathname !== "/") router.push("/");
        requestAnimationFrame(focusInput);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pathname, router]);

  // Who is signed in (account or demo persona). Only on pages with the app
  // shell; the login and register pages reload the app after signing in.
  const authPage = AUTH_PAGES.includes(pathname);
  useEffect(() => {
    if (!s.hydrated || authPage || s.account !== undefined) return;
    let cancelled = false;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { user: null }))
      .catch(() => ({ user: null }))
      .then((data) => {
        if (!cancelled) actions.setAccount(data?.user ?? null);
      });
    return () => {
      cancelled = true;
    };
  }, [s.hydrated, authPage, s.account]);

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

  const sidebarExpanded = isDesktop ? !s.sidebarCollapsed : open;
  // Top bar: the open conversation's title (and "Demo" for seeded demo chats).
  const topChat = pathname === "/" ? s.chats.find((c) => c.id === s.activeChatId && c.messages.length > 0) : null;
  const topTitle = topChat ? chatTitle(topChat, t.newChat) : "";

  if (BARE_PAGES.includes(pathname)) {
    return (
      <div className="min-h-dvh bg-app text-fg">
        {children}
        <Toaster />
      </div>
    );
  }

  return (
    <div className="flex h-dvh overflow-hidden bg-app text-fg">
      {open && (
        <div
          aria-hidden="true"
          onClick={close}
          className="fixed inset-0 z-30 bg-overlay lg:hidden"
        />
      )}

      <aside
        id="sidebar"
        aria-label={t.appName}
        className={`fixed inset-y-0 left-0 z-40 w-[264px] shrink-0 border-r border-line bg-sidebar shadow-lg transition-[translate,visibility] duration-(--dur-slow) ease-(--ease) motion-reduce:transition-none lg:static lg:z-auto lg:translate-x-0 lg:shadow-none ${
          open ? "visible translate-x-0" : "invisible -translate-x-full"
        } ${s.sidebarCollapsed ? "lg:hidden" : "lg:visible"}`}
      >
        <Sidebar onClose={close} closeButtonRef={closeRef} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className={`flex h-14 shrink-0 items-center gap-2 border-b px-2 transition-colors sm:px-4 ${
            scrolled ? "border-line" : "border-transparent"
          }`}
        >
          <button
            ref={toggleRef}
            type="button"
            onClick={toggleSidebar}
            aria-label={t.toggleSidebar}
            aria-controls="sidebar"
            aria-expanded={sidebarExpanded}
            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-control text-muted transition-colors hover:bg-hover hover:text-fg active:bg-surface-3 ${
              s.sidebarCollapsed ? "" : "lg:hidden"
            }`}
          >
            <PanelLeft className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden />
          </button>
          <div className="flex min-w-0 flex-1 items-center gap-2 pl-1">
            {topChat ? (
              <>
                {topChat.seed && (
                  <span className="hidden shrink-0 rounded-full border border-line px-2 text-caption font-medium leading-5 text-muted sm:inline">{t.account.demoBadge}</span>
                )}
                <span className="min-w-0 truncate text-item font-medium text-fg" title={topTitle}>
                  {topTitle}
                </span>
              </>
            ) : (
              // The sidebar already shows the logo when it is open on desktop.
              // Compact lockup; its tagline caption only where there is room.
              <Logo
                variant="compact"
                size={28}
                lang={s.lang}
                className={`shrink-0 [&_.tagline-1]:hidden md:[&_.tagline-1]:block max-sm:[&_.wordmark]:hidden ${s.sidebarCollapsed ? "" : "lg:hidden"}`}
              />
            )}
            {config && (
              <span className="hidden shrink-0 truncate rounded-full border border-line px-2 text-caption leading-5 text-muted md:inline">
                {config.modelLabel}
              </span>
            )}
          </div>
          {pathname === "/" && s.account?.kind === "demo" && (
            <button
              type="button"
              onClick={() => actions.openGuides(null)}
              aria-haspopup="dialog"
              title={t.account.guidesButton}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-accent-soft px-3 text-label font-medium text-accent transition-colors hover:bg-surface-3"
            >
              <ListChecks className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden />
              <span className="hidden xl:inline">{t.account.guidesButton}</span>
              <span className="sr-only xl:hidden">{t.account.guidesButton}</span>
            </button>
          )}
          <ThemeToggle />
          <LanguageToggle lang={s.lang} label={t.language} />
          {pathname === "/" && (
            <button
              type="button"
              role="switch"
              aria-checked={s.temporaryMode}
              onClick={() => actions.setTemporaryMode(!s.temporaryMode)}
              title={t.temporaryHint}
              className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-label font-medium transition-colors ${
                s.temporaryMode ? "bg-accent-soft text-accent" : "text-muted hover:bg-hover hover:text-fg"
              }`}
            >
              <History className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden />
              <span className="hidden xl:inline">{t.temporary}</span>
              <span className="sr-only xl:hidden">{t.temporary}</span>
            </button>
          )}
          {/* "Urgent help": the one link to /support in the top bar (outlined danger). */}
          {pathname !== "/support" && (
            <Link
              href="/support"
              title={t.urgentHelp}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-danger-line px-3 text-label font-medium text-danger transition-colors hover:bg-danger-soft active:bg-danger-soft"
            >
              <TriangleAlert className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden />
              <span className="hidden sm:inline">{t.urgentHelp}</span>
              <span className="sr-only sm:hidden">{t.urgentHelp}</span>
            </Link>
          )}
        </header>
        <div
          className="flex min-h-0 flex-1 flex-col overflow-y-auto"
          onScrollCapture={(e) => {
            const next = e.target.scrollTop > 0;
            if (next !== scrolled) setScrolled(next);
          }}
        >
          {children}
        </div>
      </div>

      <Toaster />
      <GuidelinesPanel />

      {dialog === "palette" && <CommandPalette onClose={() => setDialog(null)} />}
      {dialog === "shortcuts" && <ShortcutsDialog onClose={() => setDialog(null)} />}

      {s.hydrated && !s.noticeSeen && (
        <Modal
          title={t.noticeTitle}
          actions={
            <button type="button" className={modalButton.primary} onClick={() => actions.acknowledgeNotice()}>
              {t.understand}
            </button>
          }
        >
          {t.noticeLines.map((line) => (
            <p key={line} className="mt-2 first:mt-0">
              {line}
            </p>
          ))}
          <p className="mt-2">{t.noticeLinks}</p>
          <p className="mt-2 flex gap-4">
            <Link href="/support" onClick={() => actions.acknowledgeNotice()} className="font-medium text-accent underline underline-offset-2">
              {t.nav.support}
            </Link>
            <Link href="/privacy" onClick={() => actions.acknowledgeNotice()} className="font-medium text-accent underline underline-offset-2">
              {t.nav.privacy}
            </Link>
          </p>
        </Modal>
      )}
    </div>
  );
}
