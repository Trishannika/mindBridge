"use client";

// components/GuidelinesPanel.js
// Persona demos: side panel "Guidelines in this demo". Lists the guidelines
// this persona's seeded conversations show (lib/personaDemos.js
// personaCoverage), each with its title, the approved survey figure if there
// is one (data/guidelines.js) and the conversations that show it. Opened from
// the top bar or from a "G9 · Survey n=430" chip (then scrolled to it).
// No network.

import { useEffect, useRef } from "react";
import { ArrowRight, X } from "lucide-react";
import Link from "next/link";
import { guidelines, SURVEY_TAG } from "../data/guidelines.js";
import { personaCoverage } from "../lib/personaDemos.js";
import { UI } from "./uiText.js";
import { actions, useAppState } from "./appStore.js";

export default function GuidelinesPanel() {
  const s = useAppState();
  const lang = s.lang === "bn" ? "bn" : "en";
  const t = UI[lang];
  const open = s.guidePanel !== null && s.account?.kind === "demo";
  const focus = s.guidePanel?.focus ?? null;
  const closeRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    if (focus) listRef.current?.querySelector(`[data-guideline="${focus}"]`)?.scrollIntoView({ block: "center" });
    function onKey(e) {
      if (e.key === "Escape") {
        e.preventDefault();
        actions.closeGuides();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, focus]);

  if (!open) return null;
  const coverage = personaCoverage(s.account.personaId);

  return (
    <>
      <div aria-hidden="true" onClick={() => actions.closeGuides()} className="fixed inset-0 z-50 bg-overlay" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="guides-title"
        className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[400px] flex-col border-l border-line bg-surface shadow-lg"
      >
        <div className="flex h-[52px] shrink-0 items-center justify-between border-b border-line pl-5 pr-2">
          <h2 id="guides-title" className="text-heading font-semibold">
            {t.account.guidesTitle}
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={() => actions.closeGuides()}
            aria-label={t.account.close}
            className="inline-flex h-8 w-8 items-center justify-center rounded-control text-muted hover:bg-hover hover:text-fg"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <p className="text-label text-muted">{t.account.guidesIntro}</p>
          <ul ref={listRef} className="mt-4 space-y-3">
            {coverage.map(({ id, conversations }) => {
              const g = guidelines[id];
              return (
                <li
                  key={id}
                  data-guideline={id}
                  className={`rounded-card border p-3.5 ${focus === id ? "border-accent bg-accent-soft/40" : "border-line"}`}
                >
                  <div className="flex items-start gap-2">
                    <span className="shrink-0 rounded-control bg-accent-soft px-1.5 py-0.5 text-caption font-semibold text-accent">{id}</span>
                    <p className="text-item font-medium">{g[lang]}</p>
                  </div>
                  {g.figure && (
                    <p className="mt-2 text-label">
                      <span className="font-semibold text-accent">{g.figure.value}</span> {g.figure[lang]}{" "}
                      <span className="whitespace-nowrap text-caption text-muted">({SURVEY_TAG[lang]})</span>
                    </p>
                  )}
                  <Link
                    href={`/welcome#${id.toLowerCase()}`}
                    onClick={() => actions.closeGuides()}
                    className="mt-2 inline-flex items-center gap-1 text-caption font-medium text-accent hover:underline"
                  >
                    {t.account.guidesAbout}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </Link>
                  <p className="mt-2 text-caption text-muted">{t.account.guidesShownIn}:</p>
                  <ul className="mt-1 flex flex-wrap gap-1.5">
                    {conversations.map((c) => (
                      <li key={c.id}>
                        <button
                          type="button"
                          onClick={() => {
                            actions.selectChat(c.chatId);
                            actions.closeGuides();
                          }}
                          className={`rounded-full border px-2.5 py-0.5 text-left text-caption font-medium transition-colors hover:border-accent/60 hover:text-accent ${
                            s.activeChatId === c.chatId ? "border-accent text-accent" : "border-line text-fg"
                          }`}
                        >
                          {c.title[lang]}
                        </button>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
        </div>
      </aside>
    </>
  );
}
