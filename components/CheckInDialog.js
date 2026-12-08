"use client";

// components/CheckInDialog.js
// G1 optional check-in: 5 questions about the last 7 days. Skippable at
// every step, never forced. Scripted (no Gemini, no network).
//
// Answers are kept in sessionStorage while the dialog runs (lib/checkIn.js).
// The dialog has NO end screen: after the last question, or on Stop once a
// question was shown, it calls onFinish(answers, keep) and the chat shows the
// closing message as a normal bot message (components/ChatView.js). Stop on
// the intro only closes the dialog. Nothing is rated or interpreted here.

import { useEffect, useId, useRef, useState } from "react";
import Modal, { modalButton } from "./Modal.js";
import Switch from "./Switch.js";
import { checkIn } from "../data/scriptedReplies.js";
import {
  choicesFor,
  clearAllAnswers,
  firstOpenQuestion,
  loadAnswers,
  loadDraft,
  saveDraft,
} from "../lib/checkIn.js";
import Markdown from "./Markdown.js";
import { pickVariant, variantList, variantText } from "../lib/fixedReplies.js";
import { toast } from "./toast.js";

// The intro uses one of 3 wording variants, never the same one as the last
// time the dialog was opened in this tab.
let lastIntro = null;
function nextIntro() {
  lastIntro = pickVariant(variantList(checkIn.intro, "en").length, lastIntro);
  return lastIntro;
}
const MD_LABELS = { code: "code", copy: "Copy", copyCode: "Copy code", copied: "Copied" };

function storageOf(kind) {
  try {
    return kind === "session" ? window.sessionStorage : window.localStorage;
  } catch {
    return null;
  }
}

/**
 * @param {{ lang: "en" | "bn", onClose: () => void,
 *   onFinish: (answers: object, keep: boolean) => void, resume?: boolean }} props
 *   resume: "Continue check-in": skip the intro, start at the first question
 *   without an answer (answers kept on this device, if any, are reused).
 */
export default function CheckInDialog({ lang, onClose, onFinish, resume = false }) {
  const l = lang === "bn" ? "bn" : "en";
  const total = checkIn.questions.length;
  const [initial] = useState(() => {
    const kept = loadAnswers(storageOf("local"));
    const answers = { ...(resume ? kept?.answers : null), ...loadDraft(storageOf("session")) };
    return { answers, kept: kept !== null, step: resume ? Math.min(firstOpenQuestion(answers), total - 1) : -1 };
  });
  // step: -1 intro, 0..total-1 questions
  const [step, setStep] = useState(initial.step);
  const [answers, setAnswers] = useState(initial.answers);
  // "Keep my answers on this device": off by default; on if the user kept them before.
  const [keep, setKeep] = useState(initial.kept);
  const [hasSaved, setHasSaved] = useState(initial.kept);
  const [intro] = useState(nextIntro);
  const done = useRef(false);
  const bodyRef = useRef(null);
  const keepId = useId();

  // Keep keyboard focus inside the dialog when the step changes.
  useEffect(() => {
    bodyRef.current?.querySelector("button, a[href]")?.focus();
  }, [step]);

  function finish(final) {
    if (done.current) return;
    done.current = true;
    onFinish(final, keep);
  }

  function next(updated) {
    if (step + 1 >= total) finish(updated);
    else setStep(step + 1);
  }

  function answer(choiceId) {
    const updated = { ...answers, [checkIn.questions[step].id]: choiceId };
    setAnswers(updated);
    saveDraft(storageOf("session"), updated);
    next(updated);
  }

  // Stop (or Escape): on the intro it only closes; once a question was shown
  // the closing message appears (the "stopped early" wording).
  function stop() {
    if (step === -1) onClose();
    else finish(answers);
  }

  function clear() {
    clearAllAnswers(storageOf("local"), storageOf("session"));
    setHasSaved(false);
    setKeep(false);
    toast("checkInCleared");
  }

  const question = step >= 0 && step < total ? checkIn.questions[step] : null;

  const actions = (
    <>
      {hasSaved && step === -1 && (
        <button type="button" onClick={clear} className={modalButton.secondary}>
          {checkIn.clear[l]}
        </button>
      )}
      <button type="button" onClick={stop} className={modalButton.secondary}>
        {checkIn.stop[l]}
      </button>
    </>
  );

  return (
    <Modal title={checkIn.title[l]} onClose={stop} actions={actions}>
      <div ref={bodyRef} lang={l}>
        {step === -1 && (
          <>
            <div className="text-fg/90 [&_.text-body]:text-item [&_ol]:my-2 [&_p]:my-2 [&_ul]:my-2">
              <Markdown text={variantText(checkIn.intro, l, intro)} labels={MD_LABELS} />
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
              {choicesFor(question.id).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => answer(c.id)}
                  aria-pressed={answers[question.id] === c.id}
                  className={`${modalButton.secondary} justify-start ${answers[question.id] === c.id ? "border-accent/60" : ""}`}
                >
                  {c[l]}
                </button>
              ))}
              <button type="button" onClick={() => next(answers)} className="self-start text-label text-muted underline underline-offset-2">
                {checkIn.skip[l]}
              </button>
            </div>
          </fieldset>
        )}
        {/* Off by default: the answers are deleted when the closing message appears. */}
        <div className="mt-4 flex items-start gap-3 border-t border-line pt-3">
          <Switch id={keepId} checked={keep} onChange={setKeep} labelledBy={`${keepId}-label`} describedBy={`${keepId}-hint`} />
          <div className="min-w-0">
            <p id={`${keepId}-label`} className="text-label font-medium text-fg">
              {checkIn.keep[l]}
            </p>
            <p id={`${keepId}-hint`} className="text-caption text-muted">
              {checkIn.keepHint[l]}
            </p>
          </div>
        </div>
      </div>
    </Modal>
  );
}
