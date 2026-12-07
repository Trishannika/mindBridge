"use client";

// components/SettingsPopover.js
// "Settings" button at the bottom of the sidebar. Opens a small popover with:
// language (BN / EN), theme (light / dark / system) and the opt-in
// statistics switch (with "Delete my shared statistics"), text size
// (Small / Medium / Large, for projectors), response style presets (length,
// tone), "Learning support" (G8), "Export chat (Markdown)", "Clear my chats"
// (this account) and "Clear chats on this device" (every account and persona).
// Escape or a click outside closes it; focus returns to the button.

import { useEffect, useId, useRef, useState } from "react";
import { Download, Monitor, Moon, RotateCcw, Settings, Sun, Trash2 } from "lucide-react";
import { downloadChatMarkdown } from "./exportChat.js";
import { toast } from "./toast.js";
import StatsSwitch from "./StatsSwitch.js";
import { UI } from "./uiText.js";
import { actions, useAppState } from "./appStore.js";

function Segmented({ label, options, value, onChange }) {
  return (
    // Equal columns that may shrink (min-w-0) with truncated labels: no
    // horizontal scrollbar and no cut-off option, even with Large text.
    <div role="group" aria-label={label} className="grid auto-cols-fr grid-flow-col gap-0.5 rounded-control bg-hover p-0.5">
      {options.map(({ value: v, label: l, Icon, lang }) => (
        <button
          key={v}
          type="button"
          lang={lang}
          onClick={() => onChange(v)}
          aria-pressed={value === v}
          title={l}
          className={`inline-flex h-7 min-w-0 items-center justify-center gap-1 rounded-[6px] px-1.5 text-caption font-medium transition-colors ${
            value === v ? "bg-surface text-fg shadow-sm" : "text-muted hover:text-fg"
          }`}
        >
          {Icon && <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />}
          <span className="truncate">{l}</span>
        </button>
      ))}
    </div>
  );
}

export default function SettingsPopover({ itemClass }) {
  const s = useAppState();
  const t = UI[s.lang];
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const buttonRef = useRef(null);
  const panelRef = useRef(null);
  const panelId = useId();
  const activeChat = s.chats.find((c) => c.id === s.activeChatId) ?? null;

  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector("button")?.focus();
    function onKey(e) {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    function onPointer(e) {
      if (!wrapRef.current?.contains(e.target)) setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointer);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative mt-0.5">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={panelId}
        className={`${itemClass} ${open ? "bg-hover" : "hover:bg-hover"}`}
      >
        <Settings className="h-4 w-4 shrink-0 text-muted" aria-hidden />
        {t.settings}
      </button>

      {open && (
        <div
          ref={panelRef}
          id={panelId}
          role="dialog"
          aria-label={t.settings}
          className="absolute bottom-full left-0 z-50 mb-2 w-[min(300px,calc(100vw-16px))] max-h-[75vh] overflow-y-auto overflow-x-hidden rounded-card border border-line bg-surface p-3 shadow-lg"
        >
          <p className="section-label mb-1.5">{t.language}</p>
          <Segmented
            label={t.language}
            value={s.lang}
            onChange={(v) => actions.setLang(v)}
            options={[
              { value: "bn", label: "বাংলা", lang: "bn" },
              { value: "en", label: "English", lang: "en" },
            ]}
          />

          <p className="section-label mb-1.5 mt-4">{t.theme}</p>
          <Segmented
            label={t.theme}
            value={s.themePref}
            onChange={(v) => actions.setThemePref(v)}
            options={[
              { value: "light", label: t.themes.light, Icon: Sun },
              { value: "dark", label: t.themes.dark, Icon: Moon },
              { value: "system", label: t.themes.system, Icon: Monitor },
            ]}
          />

          <p className="section-label mb-1.5 mt-4">{t.textSize}</p>
          <Segmented
            label={t.textSize}
            value={s.textSize}
            onChange={(v) => actions.setTextSize(v)}
            options={[
              { value: "small", label: t.sizes.small },
              { value: "medium", label: t.sizes.medium },
              { value: "large", label: t.sizes.large },
            ]}
          />

          <p className="section-label mb-1.5 mt-4">{t.responseStyle}</p>
          <Segmented
            label={`${t.responseStyle}: ${t.lengthLabel}`}
            value={s.responseStyle.length}
            onChange={(v) => actions.setResponseStyle({ length: v })}
            options={[
              { value: "short", label: t.lengths.short },
              { value: "balanced", label: t.lengths.balanced },
              { value: "detailed", label: t.lengths.detailed },
            ]}
          />
          <div className="mt-1.5">
            <Segmented
              label={`${t.responseStyle}: ${t.toneLabel}`}
              value={s.responseStyle.tone}
              onChange={(v) => actions.setResponseStyle({ tone: v })}
              options={[
                { value: "friendly", label: t.tones.friendly },
                { value: "formal", label: t.tones.formal },
              ]}
            />
          </div>

          {/* G8: hints first, then the full answer on request. Default on. */}
          <label className="mt-3 flex cursor-pointer items-start gap-2.5">
            <input
              type="checkbox"
              checked={s.learningSupport}
              onChange={(e) => actions.setLearningSupport(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-primary"
            />
            <span>
              <span className="block text-item font-medium">{t.learningSupport}</span>
              <span className="block text-caption text-muted">{t.learningSupportHint}</span>
            </span>
          </label>

          <div className="mt-3 border-t border-line pt-3">
            <StatsSwitch idPrefix="settings" showDelete />
          </div>

          <div className="mt-3 border-t border-line pt-3">
            <button
              type="button"
              disabled={!activeChat}
              onClick={() => downloadChatMarkdown(activeChat, s.lang)}
              className="inline-flex h-8 w-full items-center gap-2 rounded-control px-2 text-item font-medium text-fg hover:bg-subtle disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download className="h-4 w-4 text-muted" aria-hidden />
              {t.exportChat}
            </button>
            <p className="mt-1 px-2 text-caption text-muted">{activeChat ? t.exportNote : t.exportNothing}</p>
          </div>

          <div className="mt-3 border-t border-line pt-3">
            <button
              type="button"
              disabled={s.chats.length === 0}
              onClick={() => {
                if (window.confirm(t.confirmClearAll)) {
                  actions.clearChats();
                  toast("cleared");
                }
              }}
              className="inline-flex h-8 w-full items-center gap-2 rounded-control px-2 text-item font-medium text-danger hover:bg-danger-soft disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" aria-hidden />
              {t.clearAll}
            </button>
            <button
              type="button"
              onClick={() => {
                if (window.confirm(t.confirmClearDevice)) {
                  actions.clearDeviceChats();
                  toast("cleared");
                }
              }}
              className="mt-0.5 inline-flex h-8 w-full items-center gap-2 rounded-control px-2 text-item font-medium text-danger hover:bg-danger-soft"
            >
              <Trash2 className="h-4 w-4" aria-hidden />
              {t.clearDevice}
            </button>
            {s.account?.kind === "demo" && (
              <button
                type="button"
                onClick={() => {
                  actions.resetDemoChats();
                  toast("demoReset");
                }}
                className="mt-0.5 inline-flex h-8 w-full items-center gap-2 rounded-control px-2 text-item font-medium text-fg hover:bg-subtle"
              >
                <RotateCcw className="h-4 w-4 text-muted" aria-hidden />
                {t.account.resetDemo}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
