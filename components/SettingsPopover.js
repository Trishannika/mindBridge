"use client";

// components/SettingsPopover.js
// "Settings" button at the bottom of the sidebar. Opens a small popover with:
// language (BN / EN), theme (light / dark / system) and the opt-in
// statistics switch (with "Delete my shared statistics").
// Escape or a click outside closes it; focus returns to the button.

import { useEffect, useId, useRef, useState } from "react";
import { Monitor, Moon, Settings, Sun } from "lucide-react";
import StatsSwitch from "./StatsSwitch.js";
import { UI } from "./uiText.js";
import { actions, useAppState } from "./appStore.js";

function Segmented({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="grid grid-flow-col gap-1 rounded-control bg-hover p-0.5">
      {options.map(({ value: v, label: l, Icon, lang }) => (
        <button
          key={v}
          type="button"
          lang={lang}
          onClick={() => onChange(v)}
          aria-pressed={value === v}
          className={`inline-flex h-7 items-center justify-center gap-1.5 rounded-[6px] px-2 text-caption font-medium transition-colors ${
            value === v ? "bg-surface text-fg shadow-sm" : "text-muted hover:text-fg"
          }`}
        >
          {Icon && <Icon className="h-3.5 w-3.5" aria-hidden />}
          {l}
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
          className="absolute bottom-full left-0 right-0 z-50 mb-2 rounded-card border border-line bg-surface p-3 shadow-lg"
        >
          <p className="mb-1.5 text-caption font-medium text-muted">{t.language}</p>
          <Segmented
            label={t.language}
            value={s.lang}
            onChange={(v) => actions.setLang(v)}
            options={[
              { value: "bn", label: "বাংলা", lang: "bn" },
              { value: "en", label: "English", lang: "en" },
            ]}
          />

          <p className="mb-1.5 mt-3 text-caption font-medium text-muted">{t.theme}</p>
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

          <div className="mt-3 border-t border-line pt-3">
            <StatsSwitch idPrefix="settings" showDelete />
          </div>
        </div>
      )}
    </div>
  );
}
