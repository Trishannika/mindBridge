"use client";

// components/NudgeCard.js
// Renders one nudge below a bot reply. Texts come only from data/nudgeTexts.js.
// Choices are saved to localStorage (unchanged). If the user opted in to
// anonymous statistics (sidebar switch), lib/telemetry.js also sends
// { sessionId, triggerId, action } for shown / thanks / not_now / why. No chat text.

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { nudgeTexts } from "../data/nudgeTexts.js";
import { logNudgeEvent } from "../lib/localStore.js";
import { logNudgeEvent as shareNudgeEvent, logNudgeShownOnce } from "../lib/telemetry.js";
import { BulbIcon, LinkIcon } from "./icons.js";

const LABELS = {
  en: { thanks: "Thanks", notNow: "Not now", why: "Why did I see this?", open: "Open support page" },
  bn: { thanks: "ধন্যবাদ", notNow: "এখন না", why: "এটা কেন দেখলাম?", open: "সাহায্যের পাতা খোলো" },
};

/**
 * @param {{ messageId?: string, triggerId: string, lang: "en" | "bn", choice?: string, onChoice: (choice: string) => void, text?: string }} props
 *   text: optional reworded wording (from /api/nudge) for the current language.
 *   Without it, the approved text from data/nudgeTexts.js is shown.
 */
export default function NudgeCard({ messageId, triggerId, lang, choice, onChoice, text }) {
  const [showWhy, setShowWhy] = useState(choice === "why");
  const whyId = useId();
  const entry = nudgeTexts[triggerId];
  const visible = Boolean(entry) && choice !== "thanks" && choice !== "not_now";

  // Opt-in statistics: count "shown" once per card (no-op unless opted in).
  useEffect(() => {
    if (visible) logNudgeShownOnce(messageId, triggerId);
  }, [visible, messageId, triggerId]);

  if (!visible) return null;

  const t = LABELS[lang] ?? LABELS.en;

  function choose(value) {
    logNudgeEvent(triggerId, value);
    shareNudgeEvent(triggerId, value);
    if (value === "why") setShowWhy(true);
    onChoice(value);
  }

  const pill =
    "rounded-full border border-teal-300 bg-white px-3 py-1 text-sm font-medium text-teal-900 transition-colors hover:bg-teal-100 dark:border-teal-700 dark:bg-zinc-900 dark:text-teal-100 dark:hover:bg-teal-900/60";

  return (
    <aside
      aria-label={lang === "bn" ? "পরামর্শ" : "Nudge"}
      className="mt-3 rounded-2xl border border-teal-200 bg-teal-50/70 p-4 text-teal-950 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-50"
    >
      <div className="flex gap-3">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200">
          <BulbIcon className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="leading-relaxed">{text ?? entry[lang] ?? entry.en}</p>
          {entry.link && (
            <Link
              href={entry.link}
              className="mt-1 inline-flex items-center gap-1 font-medium text-teal-800 underline underline-offset-2 dark:text-teal-300"
            >
              {t.open}
              <LinkIcon className="h-4 w-4" />
            </Link>
          )}
          {showWhy && (
            <p id={whyId} className="mt-2 border-l-2 border-teal-300 pl-3 text-sm text-teal-900/90 dark:border-teal-700 dark:text-teal-100/90">
              {entry.why[lang] ?? entry.why.en}
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => choose("thanks")} className={pill}>
              {t.thanks}
            </button>
            <button type="button" onClick={() => choose("not_now")} className={pill}>
              {t.notNow}
            </button>
            <button
              type="button"
              onClick={() => choose("why")}
              aria-expanded={showWhy}
              aria-controls={showWhy ? whyId : undefined}
              className={pill}
            >
              {t.why}
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
