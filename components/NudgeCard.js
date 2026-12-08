"use client";

// components/NudgeCard.js
// Renders one nudge below a bot reply. Texts come only from data/nudgeTexts.js
// (one of 3 wording variants, chosen in components/ChatView.js and stored with
// the message), shown with the markdown renderer (bold lead, short list).
// Choices are saved to localStorage only (lib/localStore.js). Nothing about
// nudges is sent to the server.

import { useId, useState } from "react";
import Link from "next/link";
import { nudgeTexts } from "../data/nudgeTexts.js";
import { logNudgeEvent } from "../lib/localStore.js";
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
 * @param {{ triggerId: string, lang: "en" | "bn", choice?: string, onChoice: (choice: string) => void, text?: string }} props
 *   text: optional reworded wording (from /api/nudge) for the current language.
 *   Without it, the approved text from data/nudgeTexts.js is shown.
 *   crisis: self-harm safety category. 999 and the verified helplines
 *   (lib/helplines.js inlineHelplines) are listed inside the card. Cards whose
 *   entry has `helplines: true` (help_request, ...) list them too.
 *   onAction: called with entry.action (e.g. "check_in") from the extra button.
 *   seeded: a card in a seeded persona demo conversation: its choices are not
 *   recorded, not even in this browser.
 *   variant: wording variant index (lib/fixedReplies.js); default the first one.
 *   lines: list 999 and the verified helplines on this card too (the Support
 *   card under the check-in closing message, G1). Not a crisis card: its
 *   "Not now" switches non-serious Support cards off for the session (G5).
 */
export default function NudgeCard({ triggerId, lang, choice, onChoice, text, crisis = false, lines = false, onAction, seeded = false, variant = 0 }) {
  const [showWhy, setShowWhy] = useState(choice === "why");
  const whyId = useId();
  const entry = nudgeTexts[triggerId];
  const visible = Boolean(entry) && choice !== "thanks" && choice !== "not_now";

  if (!visible) return null;

  const t = LABELS[lang] ?? LABELS.en;

  function choose(value) {
    // Seeded persona demo cards (lib/personaDemos.js) never log anything.
    if (!seeded) logNudgeEvent(triggerId, value);
    if (value === "why") setShowWhy(true);
    onChoice(value);
  }

  // "Why did I see this?" opens the explanation (logged as before); a second
  // click only closes it again.
  function toggleWhy() {
    if (showWhy) setShowWhy(false);
    else choose("why");
  }

  const support = crisis || lines || entry.helplines || entry.link === "/support";
  const Icon = support ? LifeBuoy : ICONS[triggerId] ?? Lightbulb;
  const l = lang === "bn" ? "bn" : "en";
  const pill =
    "inline-flex h-8 items-center gap-1 rounded-full px-3 text-label font-medium transition-colors";
  const ghost = `${pill} text-muted hover:bg-surface-3 hover:text-fg active:bg-surface-3`;
  // The Support card (serious topics, or with the helplines listed) is a
  // little stronger than an ordinary nudge card.
  const strong = crisis || lines || entry.helplines;

  // Calm, soft-tinted card with a left accent bar, icon and title. The Support
  // card for serious topics is a little stronger (border and wider bar).
  return (
    <aside
      aria-label={lang === "bn" ? "পরামর্শ" : "Nudge"}
      className={`measure relative mt-3 animate-nudge-in overflow-hidden rounded-card border py-4 pl-5 pr-4 text-item ${
        strong ? "border-support-line bg-support" : "border-nudge-line bg-nudge"
      }`}
    >
      <span aria-hidden="true" className={`absolute inset-y-0 left-0 ${strong ? "w-1" : "w-[3px]"} bg-accent`} />
      <div className="flex gap-3">
        <span aria-hidden="true" className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
          <Icon className="h-4 w-4" strokeWidth={2} />
        </span>
        <div className="min-w-0 flex-1">
          {entry.title && (
            <p className="section-label leading-7">{entry.title[l] ?? entry.title.en}</p>
          )}
          <div className="mt-0.5 text-fg/90 [&_.text-body]:text-item [&_li]:pl-0.5 [&_ol]:my-2 [&_ol]:space-y-0.5 [&_p]:my-2 [&_ul]:my-2 [&_ul]:space-y-0.5">
            <Markdown text={text ?? variantText(entry, l, variant)} labels={MD_LABELS} />
          </div>
          {(crisis || lines || entry.helplines) && <CrisisLines lang={lang} title={t.helplines} />}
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
            <p id={whyId} className="mt-3 animate-pop-in rounded-control border border-line bg-surface px-3 py-2 text-label text-muted">
              {entry.why[lang] ?? entry.why.en}
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => choose("thanks")} className={`${pill} border border-line bg-surface text-fg hover:border-accent/60 hover:text-accent active:bg-surface-3`}>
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
  const row = "flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-2.5";
  const num =
    "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-label font-medium text-accent transition-colors hover:border-accent/60 hover:bg-accent-soft active:bg-surface-3";
  return (
    <div className="mt-3">
      <p className="section-label">{title}</p>
      <ul className="mt-2 divide-y divide-line overflow-hidden rounded-control border border-line bg-surface">
        {/* 999 in its own, distinct row. */}
        <li className={`${row} bg-danger-soft`}>
          <span className="font-medium text-danger">{emergency.name}</span>
          <a
            href={`tel:${emergency.tel}`}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-danger-line bg-surface px-3 text-label font-medium text-danger transition-colors hover:bg-danger-soft active:bg-danger-soft"
          >
            <Phone className="h-4 w-4" aria-hidden />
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
              <Phone className="h-4 w-4" aria-hidden />
              {line.number}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
