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
import { ArrowRight } from "lucide-react";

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
    "inline-flex h-7 items-center rounded-full border border-line bg-surface px-3 text-caption font-medium text-fg transition-colors hover:border-accent/60 hover:text-accent";

  // Subtle card, 1px border, 12px radius, 3px accent bar on the left.
  return (
    <aside
      aria-label={lang === "bn" ? "পরামর্শ" : "Nudge"}
      className="relative mt-3 overflow-hidden rounded-card border border-line bg-subtle py-3 pl-[18px] pr-4 text-item"
    >
      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[3px] bg-accent" />
      <div>
        <div className="min-w-0">
          <p className="text-fg">{text ?? entry[lang] ?? entry.en}</p>
          {entry.link && (
            <Link
              href={entry.link}
              className="mt-1 inline-flex items-center gap-1 rounded-control font-medium text-accent underline underline-offset-2"
            >
              {t.open}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          )}
          {showWhy && (
            <p id={whyId} className="mt-2 text-label text-muted">
              {entry.why[lang] ?? entry.why.en}
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-1.5">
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
