"use client";

// components/CheckInDialog.js
// G1 optional check-in: 5 questions, 3 answer choices each, "in the last 7
// days". Skippable at every step, never forced. Scripted (no Gemini, no
// network). Answers are saved only in this browser (lib/checkIn.js) and can
// be cleared here or with "Delete everything" on the Privacy page.
// The end screen shows no score, no label and no interpretation.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Modal, { modalButton } from "./Modal.js";
import { checkIn } from "../data/scriptedReplies.js";
import { clearAnswers, loadAnswers, nobodyToTalkTo, saveAnswers } from "../lib/checkIn.js";
import { inlineHelplines } from "../lib/helplines.js";
import { getState } from "./appStore.js";
import Markdown from "./Markdown.js";
import { pickVariant, variantList, variantText } from "../lib/fixedReplies.js";

// Intro and outro use one of 3 wording variants, never the same one as the
// last time the dialog was opened in this tab.
const lastShown = { intro: null, end: null };
function nextVariant(part) {
  lastShown[part] = pickVariant(variantList(checkIn[part], "en").length, lastShown[part]);
  return lastShown[part];
}
const MD_LABELS = { code: "code", copy: "Copy", copyCode: "Copy code", copied: "Copied" };
import { toast } from "./toast.js";

function local() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export default function CheckInDialog({ lang, onClose }) {
  const l = lang === "bn" ? "bn" : "en";
  const total = checkIn.questions.length;
  // step: -1 intro, 0..total-1 questions, total = end
  const [step, setStep] = useState(-1);
  const [answers, setAnswers] = useState({});
  const [hasSaved, setHasSaved] = useState(() => loadAnswers(local()) !== null);
  const [variant] = useState(() => ({ intro: nextVariant("intro"), end: nextVariant("end") }));
  const bodyRef = useRef(null);

  // Keep keyboard focus inside the dialog when the step changes.
  useEffect(() => {
    bodyRef.current?.querySelector("button, a[href]")?.focus();
  }, [step]);

  function next(updated) {
    if (step + 1 >= total) {
      saveAnswers(local(), updated);
      setHasSaved(true);
    }
    setStep(step + 1);
  }

  function answer(choiceId) {
    const updated = { ...answers, [checkIn.questions[step].id]: choiceId };
    setAnswers(updated);
    next(updated);
  }

  function clear() {
    clearAnswers(local());
    setHasSaved(false);
    toast("checkInCleared");
  }

  const question = step >= 0 && step < total ? checkIn.questions[step] : null;
  // G5: helplines only after the user's own signal (nobody to talk to) and
  // not after a "not now" on a Support card in this session.
  const showLines = step === total && nobodyToTalkTo(answers) && !getState().session?.supportSnoozed;
  const lines = showLines ? inlineHelplines(l) : null;

  const actions = (
    <>
      {hasSaved && (step === -1 || step === total) && (
        <button type="button" onClick={clear} className={modalButton.secondary}>
          {checkIn.clear[l]}
        </button>
      )}
      <button type="button" onClick={onClose} className={step === total ? modalButton.primary : modalButton.secondary}>
        {step === total ? (l === "bn" ? "বন্ধ করো" : "Close") : checkIn.stop[l]}
      </button>
    </>
  );

  return (
    <Modal title={checkIn.title[l]} onClose={onClose} actions={actions}>
      <div ref={bodyRef} lang={l}>
        {step === -1 && (
          <>
            <div className="text-fg/90 [&_.text-body]:text-item [&_ol]:my-2 [&_p]:my-2 [&_ul]:my-2">
              <Markdown text={variantText(checkIn.intro, l, variant.intro)} labels={MD_LABELS} />
            </div>
            <button type="button" onClick={() => setStep(0)} className={`${modalButton.primary} mt-4`}>
              {checkIn.start[l]}
            </button>
          </>
        )}
        {question && (
          <fieldset>
            <legend className="text-caption text-muted">
              {checkIn.progress[l].replace("{n}", String(step + 1)).replace("{total}", String(total))}
            </legend>
            <p className="mt-1 font-medium">{question[l]}</p>
            <div className="mt-3 flex flex-col gap-2">
              {checkIn.choices.map((c) => (
                <button key={c.id} type="button" onClick={() => answer(c.id)} className={`${modalButton.secondary} justify-start`}>
                  {c[l]}
                </button>
              ))}
              <button type="button" onClick={() => next(answers)} className="self-start text-label text-muted underline underline-offset-2">
                {checkIn.skip[l]}
              </button>
            </div>
          </fieldset>
        )}
        {step === total && (
          <>
            <div className="[&_.text-body]:text-item [&_ol]:my-2 [&_p]:my-2 [&_ul]:my-2">
              <Markdown text={variantText(checkIn.end, l, variant.end)} labels={MD_LABELS} />
            </div>
            {lines && (
              <ul className="mt-2 space-y-1">
                {[lines.emergency, ...lines.lines].map((line) => (
                  <li key={line.name} className="flex flex-wrap gap-x-2">
                    <span>{line.name}</span>
                    <a href={`tel:${line.tel}`} className="font-medium text-accent underline underline-offset-2">
                      {line.number}
                    </a>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/support" onClick={onClose} className="mt-2 inline-block font-medium text-accent underline underline-offset-2">
              {l === "bn" ? "সাহায্যের পাতা খোলো" : "Open support page"}
            </Link>
          </>
        )}
      </div>
    </Modal>
  );
}
