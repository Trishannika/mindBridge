"use client";

// components/SettingsDialog.js
// Settings, opened from the sidebar "Settings" item. A centred modal dialog
// (max 760px wide, max 80vh tall) with a category list on the left and the
// selected category on the right. Under 640px it is a full-screen sheet: the
// category list is the first screen, a category opens its own screen, and the
// back arrow returns to the list.
//
// Categories and rows come from lib/settingsModel.js (so tests can check that
// no setting was dropped). Every change applies at once, is saved under the
// SAME localStorage keys as before (components/appStore.js), and shows a small
// "Saved" toast. There is no Save button.
//
// Accessibility: role="dialog" + aria-modal, focus moves inside and is trapped
// there, Esc and a backdrop click close it, focus returns to the Settings item.
// The category list is a vertical tablist: arrow keys, Home and End move
// between categories; Tab moves through the rows.
//
// No setting here changes the rules, the safety layer or the API logic. The
// Nudges switches only hide cards (lib/nudgePrefs.js); Support for serious
// topics is always shown. "Export chats" builds the file in the browser
// (lib/exportChats.js) with no network call.

import { Fragment, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Database,
  Info,
  Lightbulb,
  Lock,
  Shield,
  SlidersHorizontal,
  UserRound,
  X,
} from "lucide-react";
import Modal, { modalButton } from "./Modal.js";
import Switch from "./Switch.js";
import { toast } from "./toast.js";
import { UI } from "./uiText.js";
import { actions, chatTitle, useAppState } from "./appStore.js";
import { downloadChatMarkdown } from "./exportChat.js";
import { deleteAccount, logOut } from "./session.js";
import { personas } from "../data/personas.js";
import { sanitize } from "../lib/sanitizer.js";
import { seedMessageView } from "../lib/personaDemos.js";
import { clearAllAnswers } from "../lib/checkIn.js";
import { buildChatsExport, chatsExportFileName } from "../lib/exportChats.js";
import { APP_VERSION, SETTINGS_CATEGORIES, moveCategory, visibleRows } from "../lib/settingsModel.js";

const ICONS = {
  general: SlidersHorizontal,
  learning: BookOpen,
  nudges: Lightbulb,
  privacy: Shield,
  data: Database,
  account: UserRound,
  about: Info,
};

const button = {
  secondary:
    "inline-flex h-9 items-center justify-center whitespace-nowrap rounded-control border border-line bg-surface px-3.5 text-item font-medium text-fg transition-colors duration-150 hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
  danger:
    "inline-flex h-9 items-center justify-center whitespace-nowrap rounded-control border border-danger-line bg-surface px-3.5 text-item font-medium text-danger transition-colors duration-150 hover:bg-danger-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
  dangerFill:
    "inline-flex h-9 items-center rounded-control bg-danger-fill px-4 text-item font-medium text-danger-contrast transition-colors hover:bg-danger-fill-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
};

/** One setting: label and optional helper on the left, the control on the right. */
function Row({ id, label, hint, children, stack = false }) {
  return (
    <div
      className={`flex gap-x-4 gap-y-2 border-b border-line py-4 last:border-b-0 ${
        stack ? "flex-col items-stretch" : "flex-wrap items-center justify-between"
      }`}
    >
      <div className="min-w-[10rem] flex-1">
        <div id={`${id}-label`} className="text-item font-medium text-fg">
          {label}
        </div>
        {hint && (
          <p id={`${id}-hint`} className="mt-0.5 text-caption text-muted">
            {hint}
          </p>
        )}
      </div>
      {children && <div className="flex shrink-0 items-center gap-2">{children}</div>}
    </div>
  );
}

function Select({ id, value, onChange, options }) {
  return (
    <div className="relative">
      <select
        id={id}
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-hint`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 min-w-[8.5rem] cursor-pointer appearance-none rounded-control border border-line bg-surface py-0 pl-3 pr-9 text-item text-fg transition-colors duration-150 hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {options.map(({ value: v, label, lang }) => (
          <option key={v} value={v} lang={lang}>
            {label}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
    </div>
  );
}

function AlwaysOn({ text }) {
  return (
    <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-subtle px-2.5 text-caption font-medium text-muted">
      <Lock className="h-3.5 w-3.5" aria-hidden />
      {text}
    </span>
  );
}

const isPhone = () => {
  try {
    return window.matchMedia("(max-width: 639px)").matches;
  } catch {
    return false;
  }
};

export default function SettingsDialog({ onClose, onNavigate, returnFocusRef }) {
  const s = useAppState();
  const t = UI[s.lang];
  const d = t.settingsDialog;
  const router = useRouter();
  const [category, setCategory] = useState("general");
  // Phones: "list" (category list) or "detail" (one category). Ignored on wider screens.
  const [screen, setScreen] = useState("list");
  const [confirm, setConfirm] = useState(null); // null | "clearMine" | "clearDevice" | "deleteAccount"
  const [accountError, setAccountError] = useState(false);
  const [busy, setBusy] = useState(false);
  // About > "Check Gemini connection": null | { checking: true } | { ok, reason, model }.
  const [geminiCheck, setGeminiCheck] = useState(null);
  const panelRef = useRef(null);
  const tabRefs = useRef({});
  const confirmRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const baseId = useId();
  const titleId = `${baseId}-title`;

  useEffect(() => {
    onCloseRef.current = onClose;
    confirmRef.current = confirm;
  });

  // Focus inside on open, trap Tab, Esc closes; focus returns to the Settings item.
  useEffect(() => {
    const el = panelRef.current;
    const returnTo = returnFocusRef?.current ?? null;
    const focusables = () =>
      [...el.querySelectorAll('button, a[href], select, input, [tabindex]:not([tabindex="-1"])')].filter(
        (n) => !n.disabled && n.offsetParent !== null,
      );
    const first = el.querySelector('[role="tab"][aria-selected="true"]');
    (first && first.offsetParent !== null ? first : focusables()[0])?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(e) {
      // App shortcuts (window listeners: Esc closes the phone drawer, Ctrl+K,
      // "?", "/") stay off while Settings is open.
      e.stopPropagation();
      if (confirmRef.current) return; // the confirm dialog handles its own keys
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
      } else if (e.key === "Tab") {
        const list = focusables();
        if (list.length === 0) return;
        const firstEl = list[0];
        const lastEl = list[list.length - 1];
        if (!el.contains(document.activeElement)) {
          e.preventDefault();
          firstEl.focus();
        } else if (e.shiftKey && document.activeElement === firstEl) {
          e.preventDefault();
          lastEl.focus();
        } else if (!e.shiftKey && document.activeElement === lastEl) {
          e.preventDefault();
          firstEl.focus();
        }
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      if (returnTo instanceof HTMLElement) returnTo.focus();
    };
  }, [returnFocusRef]);

  const kind = s.account?.kind ?? null;
  const who = { kind };
  const activeChat = s.chats.find((c) => c.id === s.activeChatId) ?? null;
  const tabId = (c) => `${baseId}-tab-${c}`;
  const panelId = `${baseId}-panel`;

  function saved() {
    toast("saved");
  }

  function selectCategory(c, { focus = false, open = false } = {}) {
    setCategory(c);
    if (open) setScreen("detail");
    if (focus) tabRefs.current[c]?.focus();
  }

  function onTabKey(e) {
    const next = moveCategory(category, e.key);
    if (next !== category) {
      e.preventDefault();
      selectCategory(next, { focus: true });
    }
  }

  function backToList() {
    setScreen("list");
    // Next frame: the list is visible again on phones.
    requestAnimationFrame(() => tabRefs.current[category]?.focus());
  }

  function navigate() {
    onClose();
    onNavigate?.();
  }

  /** One GET /api/gemini-check. Shows only ok / reason code / model name. */
  async function runGeminiCheck() {
    setGeminiCheck({ checking: true });
    try {
      const res = await fetch("/api/gemini-check", { cache: "no-store" });
      const data = await res.json().catch(() => null);
      const reason = typeof data?.reason === "string" && /^[a-z_]{1,32}$/.test(data.reason) ? data.reason : null;
      const word = (v) => (typeof v === "string" && /^[A-Za-z0-9._\-/]{1,80}$/.test(v) ? v : "");
      setGeminiCheck({
        ok: data?.ok === true,
        reason: reason ?? (res.status === 401 ? "unauthorized" : "other"),
        model: word(data?.model),
        // Effective settings, to compare local and production at a glance.
        settings: [
          word(data?.styleDefault),
          Number.isFinite(data?.maxOutputTokens) ? `${data.maxOutputTokens} tokens` : "",
          word(data?.thinking) ? `thinking ${data.thinking}` : "",
        ]
          .filter(Boolean)
          .join(", "),
      });
    } catch {
      setGeminiCheck({ ok: false, reason: "network", model: "", settings: "" });
    }
  }

  function exportJson() {
    const doc = buildChatsExport(s.chats, {
      mask: sanitize,
      title: (c) => chatTitle(c, t.untitled),
      messageText: (m) => (m.seed ? seedMessageView(m, s.lang).text : m.text),
    });
    const url = URL.createObjectURL(new Blob([JSON.stringify(doc, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = chatsExportFileName();
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("exported");
  }

  /** G1: deletes kept check-in answers and any unfinished draft (this browser only). */
  function clearCheckInAnswers() {
    try {
      clearAllAnswers(window.localStorage, window.sessionStorage);
    } catch {
      // storage blocked: nothing was kept
    }
    toast("checkInCleared");
  }

  async function runConfirm() {
    const what = confirm;
    if (what === "clearMine") {
      actions.clearChats();
      toast("cleared");
    } else if (what === "clearDevice") {
      actions.clearDeviceChats();
      toast("cleared");
    } else if (what === "deleteAccount") {
      setBusy(true);
      setAccountError(false);
      const ok = await deleteAccount(router);
      setBusy(false);
      if (!ok) {
        setAccountError(true);
        setConfirm(null);
        return;
      }
      toast("accountDeleted");
      setConfirm(null);
      onClose();
      return;
    }
    setConfirm(null);
  }

  /** Label and helper of a row from the UI text. */
  const text = (id) => {
    const [label, hint] = d.rows[id] ?? [id, ""];
    return { label, hint: hint || null };
  };

  function renderRow(row) {
    const { id } = row;
    const rid = `${baseId}-${id}`;
    const { label, hint } = text(id);
    const common = { id: rid, label, hint };
    switch (id) {
      case "theme":
        return (
          <Row {...common}>
            <Select
              id={rid}
              value={s.themePref}
              onChange={(v) => (actions.setThemePref(v), saved())}
              options={["dark", "light", "system"].map((v) => ({ value: v, label: d.options.theme[v] }))}
            />
          </Row>
        );
      case "language":
        return (
          <Row {...common}>
            <Select
              id={rid}
              value={s.langPref === "auto" ? "auto" : s.lang}
              onChange={(v) => (actions.setLangPref(v), saved())}
              options={[
                { value: "auto", label: d.options.language.auto },
                { value: "bn", label: "বাংলা", lang: "bn" },
                { value: "en", label: "English", lang: "en" },
              ]}
            />
          </Row>
        );
      case "responseLength":
        return (
          <Row {...common}>
            <Select
              id={rid}
              value={s.responseStyle.length}
              onChange={(v) => (actions.setResponseStyle({ length: v }), saved())}
              options={["short", "balanced", "detailed"].map((v) => ({ value: v, label: t.lengths[v] }))}
            />
          </Row>
        );
      case "responseTone":
        return (
          <Row {...common}>
            <Select
              id={rid}
              value={s.responseStyle.tone}
              onChange={(v) => (actions.setResponseStyle({ tone: v }), saved())}
              options={["friendly", "formal"].map((v) => ({ value: v, label: t.tones[v] }))}
            />
          </Row>
        );
      case "textSize":
        return (
          <Row {...common}>
            <Select
              id={rid}
              value={s.textSize}
              onChange={(v) => (actions.setTextSize(v), saved())}
              options={["small", "medium", "large"].map((v) => ({ value: v, label: d.options.textSize[v] }))}
            />
          </Row>
        );
      case "learningSupport":
        return (
          <Row {...common}>
            <Switch
              id={rid}
              checked={s.learningSupport}
              labelledBy={`${rid}-label`}
              describedBy={`${rid}-hint`}
              onChange={(on) => (actions.setLearningSupport(on), saved())}
            />
          </Row>
        );
      case "breakReminders":
      case "tryItFirst":
      case "privacyWarnings":
        return (
          <Row {...common}>
            <Switch
              id={rid}
              checked={s.nudgePrefs[id] !== false}
              labelledBy={`${rid}-label`}
              describedBy={`${rid}-hint`}
              onChange={(on) => (actions.setNudgePref(id, on), saved())}
            />
          </Row>
        );
      case "supportAlways":
      case "imageWarnings":
        return (
          <Row {...common}>
            <AlwaysOn text={d.alwaysOn} />
          </Row>
        );
      case "storedData":
        return <Row {...common} />;
      case "whyNudges":
      case "privacyPage":
      case "aboutPage":
      case "supportPage":
        return (
          <Row {...common}>
            <Link href={row.href} onClick={navigate} className={button.secondary} aria-describedby={hint ? `${rid}-hint` : undefined}>
              {d.open}
              <ChevronRight className="ml-1 h-4 w-4 text-muted" aria-hidden />
              <span className="sr-only">: {label}</span>
            </Link>
          </Row>
        );
      case "exportJson":
        return (
          <Row {...common}>
            <button type="button" className={button.secondary} onClick={exportJson} disabled={s.chats.length === 0}>
              {d.buttons.exportJson}
              <span className="sr-only">: {label}</span>
            </button>
          </Row>
        );
      case "exportMarkdown":
        return (
          <Row {...common} hint={activeChat ? hint : t.exportNothing}>
            <button
              type="button"
              className={button.secondary}
              disabled={!activeChat}
              onClick={() => downloadChatMarkdown(activeChat, s.lang)}
            >
              {d.buttons.exportMarkdown}
              <span className="sr-only">: {label}</span>
            </button>
          </Row>
        );
      case "clearMine":
      case "clearDevice":
        return (
          <Row {...common}>
            <button
              type="button"
              className={button.danger}
              disabled={id === "clearMine" && s.chats.length === 0}
              onClick={() => setConfirm(id)}
            >
              {d.buttons[id]}
              <span className="sr-only">: {label}</span>
            </button>
          </Row>
        );
      case "clearCheckIn":
        return (
          <Row {...common}>
            <button type="button" className={button.secondary} onClick={clearCheckInAnswers}>
              {d.buttons.clearCheckIn}
              <span className="sr-only">: {label}</span>
            </button>
          </Row>
        );
      case "resetDemo":
        return (
          <Row {...common}>
            <button type="button" className={button.secondary} onClick={() => (actions.resetDemoChats(), toast("demoReset"))}>
              {d.buttons.resetDemo}
              <span className="sr-only">: {label}</span>
            </button>
          </Row>
        );
      case "who": {
        const persona = kind === "demo" ? personas.find((p) => p.id === s.account.personaId) : null;
        const value = persona ? t.account.demoAs(persona.name[s.lang]) : kind === "account" ? s.account.email : d.notSignedIn;
        return (
          <Row id={rid} label={label} hint={null}>
            <span className="max-w-[16rem] truncate text-item text-muted" title={value}>
              {value}
            </span>
          </Row>
        );
      }
      case "logout":
        return kind ? (
          <Row {...common}>
            <button type="button" className={button.secondary} onClick={() => (onClose(), logOut(router))}>
              {d.buttons.logout}
            </button>
          </Row>
        ) : null;
      case "deleteAccount":
        return (
          <Row {...common} hint={accountError ? d.deleteAccountFailed : hint}>
            <button type="button" className={button.danger} onClick={() => setConfirm("deleteAccount")}>
              {d.buttons.deleteAccount}
              <span className="sr-only">: {label}</span>
            </button>
          </Row>
        );
      case "version":
        return (
          <Row id={rid} label={label} hint={null}>
            <span className="text-item tabular-nums text-muted">v{APP_VERSION}</span>
          </Row>
        );
      case "geminiCheck": {
        const r = d.geminiCheckResult;
        const result = !geminiCheck
          ? null
          : geminiCheck.checking
            ? r.checking
            : `${geminiCheck.ok ? r.ok(geminiCheck.model || "?") : r.failed(geminiCheck.reason)}${
                geminiCheck.settings ? ` (${geminiCheck.settings})` : ""
              }`;
        return (
          <Row {...common} hint={result ?? hint}>
            <span className="sr-only" aria-live="polite">
              {result ?? ""}
            </span>
            <button
              type="button"
              className={button.secondary}
              onClick={runGeminiCheck}
              disabled={Boolean(geminiCheck?.checking)}
            >
              {d.buttons.geminiCheck}
              <span className="sr-only">: {label}</span>
            </button>
          </Row>
        );
      }
      case "aboutNote":
        return (
          <div className="pt-4">
            <p className="rounded-control bg-subtle px-3 py-2.5 text-caption text-muted">{label}</p>
          </div>
        );
      default:
        return null;
    }
  }

  const rows = visibleRows(category, who);
  const confirmText = confirm ? d.confirm[confirm] : null;

  return createPortal(
    <div className="fixed inset-0 z-[65] flex items-stretch justify-center sm:items-center sm:p-4">
      {/* Backdrop: a click closes the dialog. */}
      <div aria-hidden className="absolute inset-0 animate-fade-in bg-overlay" onClick={() => !confirm && onClose()} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex h-full w-full animate-dialog-in flex-col overflow-hidden bg-surface text-fg sm:h-[min(560px,80vh)] sm:max-h-[80vh] sm:max-w-[760px] sm:rounded-[16px] sm:border sm:border-line sm:shadow-lg"
      >
        {/* Header */}
        <div className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-3 sm:px-5">
          {screen === "detail" && (
            <button
              type="button"
              onClick={backToList}
              aria-label={d.back}
              className="inline-flex h-9 w-9 items-center justify-center rounded-control text-muted transition-colors hover:bg-hover hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:hidden"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden />
            </button>
          )}
          <h2 id={titleId} className="min-w-0 flex-1 truncate text-heading font-semibold">
            <span className={screen === "detail" ? "hidden sm:inline" : ""}>{t.settings}</span>
            {screen === "detail" && <span className="sm:hidden">{d.categories[category]}</span>}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={d.close}
            className="inline-flex h-9 w-9 items-center justify-center rounded-control text-muted transition-colors hover:bg-hover hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        <div className="flex min-h-0 flex-1">
          {/* Category list: left column on wider screens, first screen on phones. */}
          <div
            role="tablist"
            aria-orientation="vertical"
            aria-label={d.categoriesLabel}
            className={`${screen === "detail" ? "hidden sm:flex" : "flex"} w-full shrink-0 flex-col gap-0.5 overflow-y-auto p-2 sm:w-[200px] sm:border-r sm:border-line sm:p-3`}
          >
            {SETTINGS_CATEGORIES.map((c) => {
              const Icon = ICONS[c];
              const selected = c === category;
              return (
                <button
                  key={c}
                  ref={(n) => (tabRefs.current[c] = n)}
                  id={tabId(c)}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={panelId}
                  tabIndex={selected ? 0 : -1}
                  onKeyDown={onTabKey}
                  onClick={() => selectCategory(c, { open: isPhone() })}
                  className={`flex h-11 w-full items-center gap-3 rounded-control px-3 text-left text-item transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9 sm:gap-2.5 sm:px-2.5 ${
                    selected ? "font-medium text-fg sm:bg-primary-soft" : "text-fg/90 hover:bg-hover"
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${selected ? "text-accent" : "text-muted"}`} strokeWidth={1.75} aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{d.categories[c]}</span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted sm:hidden" aria-hidden />
                </button>
              );
            })}
          </div>

          {/* Selected category. Scrolls inside the dialog only; never sideways. */}
          <div
            id={panelId}
            role="tabpanel"
            aria-labelledby={tabId(category)}
            tabIndex={-1}
            className={`${screen === "list" ? "hidden sm:block" : "block"} min-w-0 flex-1 overflow-y-auto overflow-x-hidden px-4 pb-4 sm:px-6`}
          >
            <h3 className="sr-only">{d.categories[category]}</h3>
            {rows.map((row) => (
              <Fragment key={row.id}>{renderRow(row)}</Fragment>
            ))}
          </div>
        </div>
      </div>

      {confirm && confirmText && (
        <Modal
          title={confirmText[0]}
          onClose={() => !busy && setConfirm(null)}
          actions={
            <>
              <button type="button" className={modalButton.secondary} onClick={() => setConfirm(null)} disabled={busy}>
                {d.cancel}
              </button>
              <button type="button" className={button.dangerFill} onClick={runConfirm} disabled={busy}>
                {confirmText[2]}
              </button>
            </>
          }
        >
          <p className="text-muted">{confirmText[1]}</p>
        </Modal>
      )}
    </div>,
    document.body,
  );
}
