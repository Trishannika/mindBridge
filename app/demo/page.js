"use client";

// app/demo/page.js
// Scripted demo with FICTIONAL personas (data/personas.js).
// - Bot replies are scripted. Gemini is never called here.
// - The nudge for each step comes from the REAL rules: lib/demo.js runs
//   lib/rules.js evaluate() with the step's message and ctx. Nothing is hard-coded.
// - The nudge card is the normal NudgeCard. Its statistics call only sends
//   anything if the user turned on the statistics switch (lib/telemetry.js).

import { useEffect, useState } from "react";
import { useAppState } from "../../components/appStore.js";
import PageContainer, { card } from "../../components/PageContainer.js";
import { UI } from "../../components/uiText.js";
import { BotMessage, UserMessage } from "../../components/Message.js";
import { personas } from "../../data/personas.js";
import { nudgeTexts } from "../../data/nudgeTexts.js";
import { triggers } from "../../lib/triggers.js";
import { runPersona } from "../../lib/demo.js";

const AUTO_PLAY_MS = 2200;

const TEXT = {
  en: {
    title: "Demo",
    intro: "Pick a fictional persona and step through a scripted chat. The rules decide each nudge live; the replies are scripted.",
    choose: "Choose a persona",
    next: "Next",
    play: "Auto-play",
    pause: "Pause",
    reset: "Reset",
    step: (n, total) => `Step ${n} of ${total}`,
    startHint: "Press Next or Auto-play to start.",
    done: "End of this persona's script.",
    panel: "What the rules saw",
    noStep: "Nothing yet.",
    hour: "Local hour",
    session: "Session minutes",
    lowMood: "Low-mood messages so far",
    flags: "Detected flags",
    noFlags: "none",
    lowMoodFlag: "low-mood phrase",
    fired: "Trigger fired",
    none: "none",
    guideline: "Guideline",
    survey: "Survey line",
    cooldown: "Matched but skipped (priority or cooldown)",
    triggers: {
      direct_answer: "direct answer request",
      break: "break time",
      personal_info: "personal information",
      support: "support",
    },
    aboutTitle: "About this demo and its limits",
    about: [
      "The personas are fictional. They are not real students.",
      "The companion has not been tested with real users.",
      "There is no clinical validation.",
      "It gives no diagnosis and no treatment advice.",
      "The thresholds (late-night hours, session length, number of low-mood messages) are design choices, not validated values.",
    ],
  },
  bn: {
    title: "ডেমো",
    intro: "একটি কাল্পনিক চরিত্র বেছে নাও এবং ধাপে ধাপে একটি সাজানো চ্যাট দেখো। প্রতিটি নাজ নিয়মগুলো তখনই ঠিক করে; উত্তরগুলো আগে থেকে লেখা।",
    choose: "একটি চরিত্র বেছে নাও",
    next: "পরের ধাপ",
    play: "স্বয়ংক্রিয়ভাবে চালাও",
    pause: "থামাও",
    reset: "আবার শুরু",
    step: (n, total) => `ধাপ ${n} / ${total}`,
    startHint: "শুরু করতে \"পরের ধাপ\" বা \"স্বয়ংক্রিয়ভাবে চালাও\" চাপো।",
    done: "এই চরিত্রের স্ক্রিপ্ট শেষ।",
    panel: "নিয়মগুলো যা দেখেছে",
    noStep: "এখনও কিছু নেই।",
    hour: "স্থানীয় সময় (ঘণ্টা)",
    session: "সেশনের মিনিট",
    lowMood: "এ পর্যন্ত মন খারাপের বার্তা",
    flags: "ধরা পড়া সংকেত",
    noFlags: "কিছু নেই",
    lowMoodFlag: "মন খারাপের শব্দ",
    fired: "যে ট্রিগার চালু হয়েছে",
    none: "কোনোটি নয়",
    guideline: "নির্দেশিকা",
    survey: "জরিপের তথ্য",
    cooldown: "মিলেছে কিন্তু বাদ পড়েছে (অগ্রাধিকার বা কুলডাউন)",
    triggers: {
      direct_answer: "সরাসরি উত্তর চাওয়া",
      break: "বিরতির সময়",
      personal_info: "ব্যক্তিগত তথ্য",
      support: "সাহায্য",
    },
    aboutTitle: "এই ডেমো ও এর সীমাবদ্ধতা",
    about: [
      "চরিত্রগুলো কাল্পনিক। এরা আসল শিক্ষার্থী নয়।",
      "কম্প্যানিয়নটি আসল ব্যবহারকারীদের সঙ্গে পরীক্ষা করা হয়নি।",
      "কোনো ক্লিনিক্যাল যাচাই নেই।",
      "এটি কোনো রোগনির্ণয় বা চিকিৎসার পরামর্শ দেয় না।",
      "সীমাগুলো (গভীর রাতের সময়, সেশনের দৈর্ঘ্য, মন খারাপের বার্তার সংখ্যা) ডিজাইনের সিদ্ধান্ত, যাচাই করা মান নয়।",
    ],
  },
};

const button =
  "inline-flex h-9 items-center rounded-control border border-line bg-surface px-3.5 text-item font-medium transition-colors hover:bg-subtle disabled:cursor-not-allowed disabled:opacity-50";

export default function DemoPage() {
  const s = useAppState();
  const lang = s.lang;
  const t = TEXT[lang] ?? TEXT.en;
  const ui = UI[lang];

  const [personaId, setPersonaId] = useState(personas[0].id);
  const [revealed, setRevealed] = useState(0); // number of steps shown
  const [playing, setPlaying] = useState(false);
  const [choices, setChoices] = useState({}); // step index -> nudge choice

  const persona = personas.find((p) => p.id === personaId) ?? personas[0];
  const results = runPersona(persona, lang); // real rules, every render
  const total = persona.steps.length;
  const finished = revealed >= total;

  // Auto-play: reveal one step per tick, stop at the end.
  useEffect(() => {
    if (!playing) return;
    const id = setTimeout(
      () => {
        if (revealed >= total) setPlaying(false);
        else setRevealed(revealed + 1);
      },
      revealed === 0 ? 300 : AUTO_PLAY_MS,
    );
    return () => clearTimeout(id);
  }, [playing, revealed, total]);

  function reset() {
    setPlaying(false);
    setRevealed(0);
    setChoices({});
  }

  function choosePersona(id) {
    setPersonaId(id);
    reset();
  }

  const current = revealed > 0 ? results[revealed - 1] : null;
  const currentTrigger = current?.nudge ? triggers.find((tr) => tr.id === current.nudge.id) : null;
  const skipped = current ? current.matched.filter((id) => id !== current.nudge?.id) : [];

  return (
    <PageContainer title={t.title} intro={t.intro}>

      <section aria-labelledby="persona-heading" className="mt-6">
        <h2 id="persona-heading" className="section-label">
          {t.choose}
        </h2>
        <ul className="mt-2 grid gap-3 sm:grid-cols-3">
          {personas.map((p) => {
            const active = p.id === personaId;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => choosePersona(p.id)}
                  aria-pressed={active}
                  className={`h-full w-full rounded-card border p-4 text-left transition-colors ${
                    active
                      ? "border-accent bg-accent-soft"
                      : "border-line bg-surface hover:bg-subtle"
                  }`}
                >
                  <span className="block text-body font-semibold">{p.name[lang] ?? p.name.en}</span>
                  <span className="mt-0.5 block text-item text-muted">{p.summary[lang] ?? p.summary.en}</span>
                  <span className="mt-2 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-caption font-medium text-amber-900 dark:bg-amber-900/50 dark:text-amber-100">
                    {p.label[lang] ?? p.label.en}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setRevealed((r) => Math.min(total, r + 1))}
          disabled={finished || playing}
          className={button}
        >
          {t.next}
        </button>
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          disabled={finished && !playing}
          aria-pressed={playing}
          className={button}
        >
          {playing ? t.pause : t.play}
        </button>
        <button type="button" onClick={reset} disabled={revealed === 0 && !playing} className={button}>
          {t.reset}
        </button>
        <span className="ml-1 text-item text-muted" aria-live="polite">
          {t.step(revealed, total)}
        </span>
      </div>

      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-label={ui.chats} className={`min-h-[16rem] p-4 sm:p-5 ${card}`}>
          {revealed === 0 ? (
            <p className="text-item text-muted">{t.startHint}</p>
          ) : (
            <ul className="flex flex-col gap-6" aria-live="polite">
              {persona.steps.slice(0, revealed).map((step, i) => {
                const r = results[i];
                const base = `demo-${persona.id}-${i}`;
                return [
                  <UserMessage key={`${base}-u`} message={{ id: `${base}-u`, text: r.message }} t={ui} />,
                  <BotMessage
                    key={`${base}-b`}
                    message={{
                      id: base,
                      text: step.botReply[lang] ?? step.botReply.en,
                      nudge: r.nudge ? { id: r.nudge.id, choice: choices[i] ?? null } : null,
                    }}
                    lang={lang}
                    t={ui}
                    onChoice={(choice) => setChoices((c) => ({ ...c, [i]: choice }))}
                  />,
                ];
              })}
            </ul>
          )}
          {finished && <p className="mt-6 text-item text-muted">{t.done}</p>}
        </section>

        <aside
          aria-labelledby="rules-heading"
          className="h-fit rounded-card border border-line bg-subtle p-4 text-item"
        >
          <h2 id="rules-heading" className="section-label">{t.panel}</h2>
          {!current ? (
            <p className="mt-2 text-muted">{t.noStep}</p>
          ) : (
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-2">
              <dt className="text-muted">{t.hour}</dt>
              <dd className="tabular-nums">{current.ctx.hour}:00</dd>
              <dt className="text-muted">{t.session}</dt>
              <dd className="tabular-nums">{current.ctx.sessionMinutes}</dd>
              <dt className="text-muted">{t.lowMood}</dt>
              <dd className="tabular-nums">{current.ctx.lowMoodCount}</dd>
              <dt className="text-muted">{t.flags}</dt>
              <dd>
                {current.matched.length === 0 && !current.lowMoodMessage
                  ? t.noFlags
                  : [
                      ...current.matched.map((id) => t.triggers[id] ?? id),
                      ...(current.lowMoodMessage ? [t.lowMoodFlag] : []),
                    ].join(", ")}
              </dd>
              <dt className="text-muted">{t.fired}</dt>
              <dd className="font-medium">
                {current.nudge ? `${t.triggers[current.nudge.id] ?? current.nudge.id} (${current.nudge.id})` : t.none}
              </dd>
              {currentTrigger && (
                <>
                  <dt className="text-muted">{t.guideline}</dt>
                  <dd>{currentTrigger.guideline}</dd>
                  <dt className="text-muted">{t.survey}</dt>
                  <dd>{nudgeTexts[currentTrigger.id]?.why[lang] ?? nudgeTexts[currentTrigger.id]?.why.en}</dd>
                </>
              )}
              {skipped.length > 0 && (
                <>
                  <dt className="text-muted">{t.cooldown}</dt>
                  <dd>{skipped.map((id) => t.triggers[id] ?? id).join(", ")}</dd>
                </>
              )}
            </dl>
          )}
        </aside>
      </div>

      <section aria-labelledby="about-heading" className={`mt-6 p-4 sm:p-5 ${card}`}>
        <h2 id="about-heading" className="text-body font-semibold">{t.aboutTitle}</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-item text-fg marker:text-muted">
          {t.about.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>
    </PageContainer>
  );
}
