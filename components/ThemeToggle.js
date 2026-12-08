"use client";

// components/ThemeToggle.js
// Icon button that switches between the dark and light theme at once (the
// 200ms colour fade is in AppShell + globals.css, off with reduced motion).
// Sun while dark, moon while light. Saves the choice under the existing key
// (actions.setThemePref -> "mindbridge.theme"), also for logged-out visitors.
// Settings > General > Theme still offers Dark, Light and System.

import { Moon, Sun } from "lucide-react";
import { actions, useAppState } from "./appStore.js";
import { UI } from "./uiText.js";
import { nextTheme } from "../lib/theme.js";

export default function ThemeToggle({ className = "" }) {
  const s = useAppState();
  const t = UI[s.lang === "bn" ? "bn" : "en"];
  const dark = s.theme !== "light";
  const label = dark ? t.themeToLight : t.themeToDark;
  const Icon = dark ? Sun : Moon;
  return (
    <button
      type="button"
      onClick={() => actions.setThemePref(nextTheme(dark ? "dark" : "light"))}
      aria-label={label}
      title={label}
      className={`inline-flex shrink-0 items-center justify-center rounded-full border border-line text-muted transition-colors hover:bg-hover hover:text-fg active:bg-surface-3 ${className || "h-9 w-9"}`}
    >
      <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden />
    </button>
  );
}
