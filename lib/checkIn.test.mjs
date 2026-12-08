// Run with: node --test
// G1 check-in closing messages (lib/checkIn.js, data/scriptedReplies.js):
// the routing rule picks wording only (lighter / heavier / partial), nothing
// is rated or labelled, texts stay in range, the heavier wording comes with
// the Support card (999 only as an emergency note), "Not now" switches
// non-serious Support cards off for the session (G5), answers are deleted
// after the closing message unless "keep" is on, no network call is made, and
// the seeded demos render the closing messages without Gemini.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkIn, replyActions } from "../data/scriptedReplies.js";
import { nudgeTexts } from "../data/nudgeTexts.js";
import { helplines } from "../data/helplines.js";
import {
  CHECKIN_DRAFT_KEY,
  CHECKIN_KEY,
  ENDING_BUTTONS,
  ROUTING,
  chooseEnding,
  clearAllAnswers,
  closingMessage,
  firstOpenQuestion,
  loadAnswers,
  loadDraft,
  saveDraft,
  settleAnswers,
} from "./checkIn.js";
import { campusLine, fillText, lastFixedVariant, variantList, wordCount } from "./fixedReplies.js";
import { inlineHelplines } from "./helplines.js";
import { EMPTY_SESSION, shouldSnooze, snoozeSupport } from "./sessionState.js";
import { planTurn } from "./chatTurn.js";
import { buildSeedChats, seedMessageView } from "./personaDemos.js";
import { UI } from "../components/uiText.js";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const LANGS = ["en", "bn"];
const NOW = Date.UTC(2026, 0, 1, 12);

function fakeStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    map,
  };
}

const ALL_LIGHT = { tired: "some", sleep: "none", workload: "some", supported: "most", someone: "yes" };

// ---------- routing ----------

test("routing: lighter, heavier or partial for the defined cases", () => {
  // lighter: everything answered, no "Most days" on strain, someone to talk to
  assert.equal(chooseEnding(ALL_LIGHT), "lighter");
  assert.equal(chooseEnding({ tired: "none", sleep: "none", workload: "none", supported: "most", someone: "yes" }), "lighter");
  // "Most days" on "felt supported" is not heavy
  assert.equal(chooseEnding({ ...ALL_LIGHT, supported: "most" }), "lighter");
  // one heavy answer alone does not switch
  assert.equal(chooseEnding({ ...ALL_LIGHT, tired: "most" }), "lighter");

  // heavier: two or more "Most days" on strain questions
  assert.equal(chooseEnding({ ...ALL_LIGHT, tired: "most", sleep: "most" }), "heavier");
  assert.equal(chooseEnding({ ...ALL_LIGHT, sleep: "most", workload: "most" }), "heavier");
  // "Not at all" supported counts as one of the two
  assert.equal(chooseEnding({ ...ALL_LIGHT, workload: "most", supported: "none" }), "heavier");
  // no_one signal ("Nobody" or "Not really") alone is enough
  assert.equal(chooseEnding({ ...ALL_LIGHT, someone: "nobody" }), "heavier");
  assert.equal(chooseEnding({ ...ALL_LIGHT, someone: "not_really" }), "heavier");
  // ... also when the user stopped early after giving it
  assert.equal(chooseEnding({ someone: "nobody" }), "heavier");
  assert.equal(chooseEnding({ tired: "most", sleep: "most" }), "heavier");

  // partial: a skip, stopping early, or nothing answered
  const skipOne = { ...ALL_LIGHT };
  delete skipOne.workload;
  assert.equal(chooseEnding(skipOne), "partial");
  assert.equal(chooseEnding({ tired: "some", sleep: "none" }), "partial");
  assert.equal(chooseEnding({}), "partial");
  assert.equal(chooseEnding(null), "partial");
  // unknown answers are ignored (they count as skipped)
  assert.equal(chooseEnding({ ...ALL_LIGHT, someone: "most" }), "partial");
  assert.equal(chooseEnding({ ...ALL_LIGHT, tired: 3 }), "partial");

  assert.deepEqual([...ROUTING.NO_ONE_CHOICES].sort(), ["nobody", "not_really"]);
});

test("routing has no numeric total: the ending does not depend on answer order or any sum", () => {
  // Same number of "Most days" answers, different questions: same ending.
  assert.equal(chooseEnding({ ...ALL_LIGHT, tired: "most", workload: "most" }), chooseEnding({ ...ALL_LIGHT, sleep: "most", tired: "most" }));
  const src = read("./checkIn.js");
  assert.doesNotMatch(src, /\bscore\b|\btotal\s*[+=]|\blevel\b|\brisk\b|\bsymptom/i);
  // The closing message never carries the wording name, a number or a label.
  for (const answers of [ALL_LIGHT, { someone: "nobody" }, {}]) {
    for (const lang of LANGS) {
      const msg = closingMessage({ answers, lang });
      const stored = JSON.stringify({ ...msg, text: "" });
      assert.doesNotMatch(stored, /lighter|heavier|partial|score|level|risk|label/i, stored);
      assert.deepEqual(Object.keys(msg).sort(), ["fixed", "nudge", "replyActions", "replyLang", "role", "text"]);
      assert.equal(msg.fixed.key, "checkin.end");
    }
  }
});

test("first open question: resumes at the first question without an answer", () => {
  assert.equal(firstOpenQuestion({}), 0);
  assert.equal(firstOpenQuestion({ tired: "some", sleep: "none" }), 2);
  assert.equal(firstOpenQuestion({ tired: "some", workload: "most" }), 1);
  assert.equal(firstOpenQuestion(ALL_LIGHT), 0);
});

// ---------- wording ----------

const FORBIDDEN_EN = /score|result|level|risk|symptom|diagnos|depress|anxi|burn-?out|insomnia|disorder|adhd|\bocd\b|bipolar|ptsd|panic|trauma|illness|condition|severe|mild|moderate/i;
const FORBIDDEN_BN = /স্কোর|ফলাফল|ঝুঁকি|লক্ষণ|উপসর্গ|মাত্রা|লেভেল|রোগ|বিষণ্ণ|উদ্বেগ|ডিপ্রেশন|অনিদ্রা|মানসিক অসুস্থ|গুরুতর|তীব্র/;

function endingVariants() {
  const out = [];
  for (const [name, entry] of Object.entries(checkIn.endings)) {
    for (const lang of LANGS) variantList(entry, lang).forEach((text, i) => out.push([`${name}.${lang}[${i}]`, text, name, lang]));
  }
  return out;
}

/** Every UI string of the check-in: dialog, buttons, menu, settings row, toast. */
function checkInUiStrings() {
  const out = [];
  const walk = (v, path) => {
    if (typeof v === "string") out.push([path, v]);
    else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${path}[${i}]`));
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, `${path}.${k}`);
  };
  walk(checkIn, "checkIn");
  walk(replyActions, "replyActions");
  // The card that offers the check-in (G1).
  walk({ title: nudgeTexts.check_in.title, variants: nudgeTexts.check_in.variants }, "nudgeTexts.check_in");
  for (const lang of LANGS) {
    const t = UI[lang];
    walk([t.checkInAction, t.checkInMenuHint, t.toast.checkInCleared, t.settingsDialog.rows.clearCheckIn], `UI.${lang}`);
  }
  return out;
}

test("no number, label, 'score', 'result', 'risk' or condition name in any closing text or check-in UI string", () => {
  const texts = [...endingVariants().map(([l, t]) => [l, t]), ...checkInUiStrings()];
  assert.ok(texts.length > 60, String(texts.length));
  for (const [label, text] of texts) {
    assert.doesNotMatch(text, FORBIDDEN_EN, `${label}: ${text}`);
    assert.doesNotMatch(text, FORBIDDEN_BN, `${label}: ${text}`);
  }
  // Closing texts: no digits except list numbers, "999" and "7 days" style counts.
  for (const [label, text] of endingVariants()) {
    const rest = text.replace(/^\d\. /gm, "").replace(/999/g, "").replace(/[+]/g, "");
    assert.doesNotMatch(rest, /[0-9০-৯]/, `${label}: a number`);
  }
});

test("every closing variant: 3 per language, 80 to 150 words, begins with a bold line", () => {
  for (const [name, entry] of Object.entries(checkIn.endings)) {
    for (const lang of LANGS) assert.equal(variantList(entry, lang).length, 3, `${name}.${lang}`);
  }
  for (const [label, text, , lang] of endingVariants()) {
    const n = wordCount(text);
    assert.ok(n >= 80 && n <= 150, `${label}: ${n} words`);
    assert.match(text, /^\*\*[^*\n]+\*\*\n\n/, `${label}: bold opening line`);
    assert.ok(!/!/.test(text), `${label}: exclamation mark`);
    assert.ok(!/\p{Extended_Pictographic}/u.test(text), `${label}: emoji`);
    assert.doesNotMatch(text, /always (be )?here|here for you|i am always/i, label);
    if (lang === "bn") assert.doesNotMatch(text, /(^|[\s,।])(তুমি|তোমার|তোমাকে)(?=[\s,।?]|$)/, `${label}: polite form`);
    assert.doesNotMatch(text, /\{campus\}|\{helplines\}/, `${label}: placeholder left`);
  }
});

test("the {campus} line appears only when the university service has a verified number", () => {
  const raw = checkIn.endings.heavier.variants.en[0];
  assert.match(raw, /\{campus\}/);
  // Today the DSW details are empty: the line and its line break are removed.
  assert.equal(campusLine("en"), "");
  assert.doesNotMatch(fillText(raw, "en"), /\n\n- if you/);
  const configured = helplines.map((h) => (h.id === "uap_dsw" ? { ...h, number: "01700-000000", checkedOn: "2026-12-01" } : h));
  assert.match(campusLine("en", configured), /^- the university student support service: UAP/);
  assert.match(campusLine("bn", configured), /^- বিশ্ববিদ্যালয়ের ছাত্র সহায়তা সেবা/);
});

// ---------- buttons and the Support card ----------

test("buttons per wording; the heavier one shows the Support card, 999 only as an emergency note", () => {
  for (const lang of LANGS) {
    const lighter = closingMessage({ answers: ALL_LIGHT, lang });
    assert.deepEqual(lighter.replyActions, ["study_plan", "ways", "done"]);
    assert.equal(lighter.nudge, null);

    const partial = closingMessage({ answers: { tired: "some" }, lang });
    assert.deepEqual(partial.replyActions, ["continue_check_in", "study_plan", "done"]);
    assert.equal(partial.nudge, null);

    const heavier = closingMessage({ answers: { ...ALL_LIGHT, someone: "nobody" }, lang });
    assert.deepEqual(heavier.replyActions, ["study_plan"]);
    assert.deepEqual(heavier.nudge, { id: "support", choice: null, pending: false, lang, lines: true });
    assert.equal(heavier.nudge.crisis, undefined); // not a crisis card: "Not now" works (G5)
  }
  assert.deepEqual(ENDING_BUTTONS.heavier, ["study_plan"]);
  for (const ids of Object.values(ENDING_BUTTONS)) for (const id of ids) assert.ok(replyActions[id]?.en && replyActions[id]?.bn, id);
  // The card is the approved Support card with its own "Not now" button and a tap-only link.
  assert.equal(nudgeTexts.support.link, "/support");
  // The helplines on the card: 999 first, then only verified entries (empty ones skipped).
  for (const lang of LANGS) {
    const { emergency, lines } = inlineHelplines(lang);
    assert.equal(emergency.number, "999");
    assert.ok(lines.length >= 1);
    for (const line of lines) assert.ok(line.number && line.checkedOn, line.name);
    assert.ok(!lines.some((l) => /UAP|ইউএপি/.test(l.name)), "empty DSW entry is skipped");
  }
  // 999 appears only in the heavier wording, and only as an emergency note.
  for (const [label, text, name] of endingVariants()) {
    const lines999 = text.split("\n").filter((l) => l.includes("999"));
    if (name !== "heavier") assert.equal(lines999.length, 0, `${label}: 999 outside the heavier wording`);
    else {
      assert.equal(lines999.length, 1, label);
      assert.match(lines999[0], /immediate danger|এখনই বিপদ|এখনই বিপদে/, `${label}: 999 only for immediate danger`);
    }
  }
});

test("G5: 'Not now' on the check-in Support card switches off further non-serious Support cards", () => {
  const heavier = closingMessage({ answers: { someone: "nobody" }, lang: "en" });
  assert.equal(shouldSnooze(heavier.nudge, "not_now"), true);
  assert.equal(shouldSnooze(heavier.nudge, "thanks"), false);
  const snoozed = snoozeSupport(EMPTY_SESSION);
  // A later check-in in the same session: same wording, but no card (a link instead).
  const again = closingMessage({ answers: { someone: "nobody" }, lang: "en", supportSnoozed: snoozed.supportSnoozed });
  assert.equal(again.nudge, null);
  assert.deepEqual(again.replyActions, ["study_plan", "ways"]);
  // The rules do not show the low-mood Support card again in this session.
  const turn = planTurn({
    text: "I feel lonely",
    now: NOW,
    sessionStart: NOW - 60_000,
    lowMoodCount: 99,
    nudgeHistory: [],
    session: { ...snoozed, checkInOffered: true },
    uiLang: "en",
  });
  assert.equal(turn.nudge, null);
});

test("no wording variant twice in a row in a conversation", () => {
  let list = [];
  for (let i = 0; i < 30; i++) {
    const msg = closingMessage({ answers: i % 2 ? ALL_LIGHT : {}, lang: "en", lastVariant: lastFixedVariant(list, "checkin.end") });
    const last = lastFixedVariant(list, "checkin.end");
    if (last !== null) assert.notEqual(msg.fixed.variant, last);
    list = [...list, msg];
  }
});

// ---------- storage and network ----------

test("answers stay in sessionStorage until the end, then are deleted unless 'keep' is on", () => {
  const local = fakeStorage();
  const session = fakeStorage();
  saveDraft(session, { tired: "most", extra: "x" });
  assert.deepEqual(loadDraft(session), { tired: "most" });
  assert.equal(local.map.size, 0, "nothing in localStorage while the check-in runs");

  // keep off (default): draft and any earlier kept answers are deleted
  local.setItem(CHECKIN_KEY, JSON.stringify({ date: "2025-12-01", answers: { tired: "none" } }));
  settleAnswers({ local, session, answers: { tired: "most" } });
  assert.equal(session.getItem(CHECKIN_DRAFT_KEY), null);
  assert.equal(local.getItem(CHECKIN_KEY), null);

  // keep on: only the cleaned answers and the date move to localStorage
  saveDraft(session, ALL_LIGHT);
  settleAnswers({ local, session, answers: { ...ALL_LIGHT, note: "x" }, keep: true, now: NOW });
  assert.equal(session.getItem(CHECKIN_DRAFT_KEY), null);
  assert.deepEqual(loadAnswers(local), { date: "2026-01-01", answers: ALL_LIGHT });

  // Settings > Data > "Clear my check-in answers"
  saveDraft(session, { tired: "some" });
  clearAllAnswers(local, session);
  assert.equal(local.getItem(CHECKIN_KEY), null);
  assert.equal(session.getItem(CHECKIN_DRAFT_KEY), null);

  // blocked storage never throws
  const blocked = { getItem: () => { throw new Error("x"); }, setItem: () => { throw new Error("x"); }, removeItem: () => { throw new Error("x"); } };
  assert.doesNotThrow(() => settleAnswers({ local: blocked, session: blocked, answers: ALL_LIGHT, keep: true }));
  assert.deepEqual(loadDraft(blocked), {});
});

test("the check-in makes no network call (fetch and sendBeacon mocked to throw)", () => {
  const realFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = () => {
    calls++;
    throw new Error("network disabled");
  };
  try {
    const local = fakeStorage();
    const session = fakeStorage();
    for (const answers of [ALL_LIGHT, { someone: "nobody" }, {}]) {
      saveDraft(session, answers);
      for (const lang of LANGS) closingMessage({ answers, lang });
      settleAnswers({ local, session, answers, keep: true });
    }
    assert.equal(calls, 0);
  } finally {
    globalThis.fetch = realFetch;
  }
  const NET = /fetch\(|XMLHttpRequest|sendBeacon|getReply|logNudgeEvent|\/api\//;
  assert.doesNotMatch(read("./checkIn.js"), NET);
  assert.doesNotMatch(read("../components/CheckInDialog.js"), NET);
  const view = read("../components/ChatView.js");
  const finish = view.slice(view.indexOf("async function handleCheckInFinish"), view.indexOf("async function handleSend"));
  assert.ok(finish.length > 200, "handleCheckInFinish found");
  assert.doesNotMatch(finish, NET);
});

test("a check-in started from a read-only demo chat opens in a new chat; the dialog closes before the closing message", () => {
  const view = read("../components/ChatView.js");
  // From a demo chat: a new chat is opened first, the seeded chat is not changed.
  assert.match(view, /function openCheckIn[^]*?\?\.readOnly\) \{\s+actions\.newChat\(\);\s+setCheckInOpen\(\{ mode, chatId: null \}\);/);
  // Other reply actions still do nothing in a read-only chat.
  assert.match(view, /openCheckIn\("resume"\);\s+if \(readOnly\) return;/);
  // The dialog is never shown over a read-only chat or another chat than its own.
  assert.match(view, /checkInOpen && !readOnly && checkInOpen\.chatId === \(s\.activeChatId \?\? null\) &&/);
  const finish = view.slice(view.indexOf("async function handleCheckInFinish"));
  assert.ok(finish.indexOf("setCheckInOpen(false)") < finish.indexOf("actions.updateMessages"));
  // The closing message never goes into a read-only chat.
  assert.match(finish, /\?\.readOnly \? null : st\.activeChatId/);
  // The Support page is never opened automatically: only links the user taps.
  assert.doesNotMatch(read("./checkIn.js") + finish.slice(0, 2000), /router\.push|location\.(href|assign)|window\.open/);
  // Seeded demo reply buttons: only "Continue check-in" is enabled.
  const msg = read("../components/Message.js");
  assert.match(msg, /const SEEDED_ACTIONS = new Set\(\["continue_check_in"\]\);/);
  assert.match(msg, /disabled=\{!onAction \|\| \(seeded && !SEEDED_ACTIONS\.has\(id\)\)\}/);
});

// ---------- seeded persona demos ----------

test("seeded demos show the partial (Trisha) and heavier (Karima) closing messages without Gemini", () => {
  const realFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = () => {
    calls++;
    throw new Error("network disabled");
  };
  try {
    const trisha = buildSeedChats("trisha").find((c) => c.id.endsWith("heavy-week"));
    const partial = trisha.messages.find((m) => m.scripted === "checkin.partial");
    assert.ok(partial, "Trisha: partial closing message");
    assert.deepEqual(partial.replyActions, ["continue_check_in", "study_plan", "done"]);
    assert.ok(partial.tags.includes("G1"));
    assert.equal(seedMessageView(partial, "en").text, variantList(checkIn.endings.partial, "bn")[0]);

    const karima = buildSeedChats("karima").find((c) => c.id.endsWith("exam-stress"));
    const heavier = karima.messages.find((m) => m.scripted === "checkin.heavier");
    assert.ok(heavier, "Karima: heavier closing message");
    assert.deepEqual(heavier.nudge, { id: "support", choice: null, pending: false, lang: "bn", lines: true });
    for (const g of ["G1", "G4", "G5"]) assert.ok(heavier.tags.includes(g), g);
    const view = seedMessageView(heavier, "bn");
    assert.equal(view.text, variantList(checkIn.endings.heavier, "bn")[0]);
    assert.equal(view.nudge.lines, true);
    assert.deepEqual(view.buttons, ["study_plan"]);
    assert.equal(calls, 0);
  } finally {
    globalThis.fetch = realFetch;
  }
});
