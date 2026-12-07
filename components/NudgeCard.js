"use client";

// components/NudgeCard.js
// Renders one nudge below a bot reply. Texts come only from data/nudgeTexts.js
// (one of 3 wording variants, chosen in components/ChatView.js and stored with
// the message), shown with the markdown renderer (bold lead, short list).
// Choices are saved to localStorage (unchanged). If the user opted in to
// anonymous statistics (sidebar switch), lib/telemetry.js also sends
// { sessionId, triggerId, action } for shown / thanks / not_now / why. No chat text.

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { nudgeTexts } from "../data/nudgeTexts.js";
import { logNudgeEvent } from "../lib/localStore.js";
import { logNudgeEvent as shareNudgeEvent, logNudgeShownOnce } from "../lib/telemetry.js";
import { ArrowRight, ChevronDown, ClipboardCheck, Coffee, HandHeart, Lightbulb, LifeBuoy, Phone, ShieldCheck } from "lucide-react";
import { inlineHelplines } from "../lib/helplines.js";
import { checkIn } from "../data/scriptedReplies.js";
import { variantText } from "../lib/fixedReplies.js";
import Markdown from "./Markdown.js";

// The card body has no code blocks; the renderer only needs these labels.
const MD_LABELS = { code: "code", copy: "Copy", copyCode: "Copy code", copied: "Copied" };

// Small icon per card kind (visual only).
const ICONS = {
  direct_answer: Lightbulb,
  direct_answer_repeat: Lightbulb,
  break: Coffee,
  personal_info: ShieldCheck,
  check_in: ClipboardCheck,
  emotional_reliance: HandHeart,
};

const LABELS = {
  en: { thanks: "Thanks", notNow: "Not now", why: "Why did I see this?", open: "Open support page", helplines: "People you can call" },
  bn: { thanks: "ধন্যবাদ", notNow: "এখন না", why: "এটা কেন দেখলাম?", open: "সাহায্যের পাতা খোলো", helplines: "যাদের ফোন করতে পারো" },
};

/**
 * @param {{ messageId?: string, triggerId: string, lang: "en" | "bn", choice?: string, onChoice: (choice: string) => void, text?: string }} props
 *   text: optional reworded wording (from /api/nudge) for the current language.
 *   Without it, the approved text from data/nudgeTexts.js is shown.
 *   crisis: self-harm safety category. 999 and the verified helplines
 *   (lib/helplines.js inlineHelplines) are listed inside the card. Cards whose
 *   entry has `helplines: true` (help_request, ...) list them too.
 *   onAction: called with entry.action (e.g. "check_in") from the extra button.
 *   seeded: a card in a seeded persona demo conversation: no local or shared
 *   statistics are recorded (no telemetry, no network).
 *   variant: wording variant index (lib/fixedReplies.js); default the first one.
 */
export default function NudgeCard({ messageId, triggerId, lang, choice, onChoice, text, crisis = false, onAction, seeded = false, variant = 0 }) {
  const [showWhy, setShowWhy] = useState(choice === "why");
  const whyId = useId();
  const entry = nudgeTexts[triggerId];
  const visible = Boolean(entry) && choice !== "thanks" && choice !== "not_now";

  // Opt-in statistics: count "shown" once per card (no-op unless opted in).
  // Seeded persona demo cards (lib/personaDemos.js) never log anything.
  useEffect(() => {
    if (visible && !seeded) logNudgeShownOnce(messageId, triggerId);
  }, [visible, messageId, triggerId, seeded]);

  if (!visible) return null;

  const t = LABELS[lang] ?? LABELS.en;

  function choose(value) {
    if (!seeded) {
      logNudgeEvent(triggerId, value);
      shareNudgeEvent(triggerId, value);
    }
    if (value === "why") setShowWhy(true);
    onChoice(value);
  }

  // "Why did I see this?" opens the explanation (logged as before); a second
  // click only closes it again.
  function toggleWhy() {
    if (showWhy) setShowWhy(false);
    else choose("why");
  }

  const support = crisis || entry.helplines || entry.link === "/support";
  const Icon = support ? LifeBuoy : ICONS[triggerId] ?? Lightbulb;
  const l = lang === "bn" ? "bn" : "en";
  const pill =
    "inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-caption font-medium transition-colors focus-visible:outline-2";
  const ghost = `${pill} text-muted hover:bg-hover hover:text-fg`;

  // Calm, soft-tinted card with a left accent bar, icon and title. The Support
  // card for serious topics is a little stronger (border and wider bar).
  return (
    <aside
      aria-label={lang === "bn" ? "পরামর্শ" : "Nudge"}
      className={`relative mt-3 overflow-hidden rounded-card border py-3 pl-[18px] pr-4 text-item ${
        crisis ? "border-accent/40 bg-accent-soft" : "border-line bg-accent-soft/50"
      }`}
    >
      <span aria-hidden="true" className={`absolute inset-y-0 left-0 ${crisis ? "w-1" : "w-[3px]"} bg-accent`} />
      <div className="flex gap-2.5">
        <span aria-hidden="true" className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface text-accent shadow-sm">
          <Icon className="h-3.5 w-3.5" strokeWidth={2} />
        </span>
        <div className="min-w-0 flex-1">
          {entry.title && (
            <p className="text-caption font-medium uppercase tracking-wide text-muted">{entry.title[l] ?? entry.title.en}</p>
          )}
          <div className="mt-0.5 text-fg/90 [&_.text-body]:text-item [&_li]:pl-0.5 [&_ol]:my-2 [&_ol]:space-y-0.5 [&_p]:my-2 [&_ul]:my-2 [&_ul]:space-y-0.5">
            <Markdown text={text ?? variantText(entry, l, variant)} labels={MD_LABELS} />
          </div>
          {(crisis || entry.helplines) && <CrisisLines lang={lang} title={t.helplines} />}
          {entry.action === "check_in" && onAction && (
            <button
              type="button"
              onClick={() => onAction("check_in", lang)}
              className="mt-1 inline-flex items-center gap-1 rounded-control font-medium text-accent underline underline-offset-2"
            >
              {checkIn.start[lang === "bn" ? "bn" : "en"]}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </button>
          )}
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
            <p id={whyId} className="mt-2 rounded-control bg-surface/70 px-2.5 py-2 text-label text-muted">
              {entry.why[lang] ?? entry.why.en}
            </p>
          )}
          <div className="-ml-2.5 mt-2 flex flex-wrap gap-1">
            <button type="button" onClick={() => choose("thanks")} className={`${pill} border border-line bg-surface text-fg hover:border-accent/60 hover:text-accent`}>
              {t.thanks}
            </button>
            <button type="button" onClick={() => choose("not_now")} className={ghost}>
              {t.notNow}
            </button>
            <button
              type="button"
              onClick={toggleWhy}
              aria-expanded={showWhy}
              aria-controls={showWhy ? whyId : undefined}
              className={ghost}
            >
              {t.why}
              <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-150 ${showWhy ? "rotate-180" : ""}`} aria-hidden />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}

/** 999 and the verified helplines, shown inline on the self-harm Support card. */
function CrisisLines({ lang, title }) {
  const { emergency, lines } = inlineHelplines(lang);
  // A clear list: name (and hours) on the left, the number as a call button.
  const row = "flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-2";
  const num = "inline-flex h-7 shrink-0 items-center gap-1 rounded-full border border-line bg-surface px-2.5 text-label font-medium text-accent hover:border-accent/60";
  return (
    <div className="mt-2.5">
      <p className="text-caption font-medium uppercase tracking-wide text-muted">{title}</p>
      <ul className="mt-1.5 divide-y divide-line overflow-hidden rounded-control border border-line bg-surface/80">
        <li className={row}>
          <span className="font-medium text-fg">{emergency.name}</span>
          <a href={`tel:${emergency.tel}`} className={num}>
            <Phone className="h-3.5 w-3.5" aria-hidden />
            {emergency.number}
          </a>
        </li>
        {lines.map((line) => (
          <li key={line.name} className={row}>
            <span className="min-w-0">
              <span className="block text-fg">{line.name}</span>
              {line.hours && <span className="block text-caption text-muted">{line.hours}</span>}
            </span>
            <a href={`tel:${line.tel}`} className={num}>
              <Phone className="h-3.5 w-3.5" aria-hidden />
              {line.number}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
