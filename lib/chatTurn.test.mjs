// Run with: node --test
// The home-page chat flow (lib/chatTurn.js planTurn, used by components/ChatView.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { planTurn } from "./chatTurn.js";
import { recordShown } from "./rules.js";
import { CONFIG } from "./triggers.js";

const NOW = Date.UTC(2026, 0, 1, 12, 0, 0);
const MIN = 60 * 1000;

function turn(over = {}) {
  return planTurn({
    text: "Explain how TCP handshakes work.",
    now: NOW,
    sessionStart: NOW - 5 * MIN,
    lowMoodCount: 0,
    nudgeHistory: [],
    localHour: 14,
    ...over,
  });
}

test("normal study question in the daytime: no nudge, Gemini allowed", () => {
  const r = turn();
  assert.equal(r.nudge, null);
  assert.equal(r.blockGemini, false);
  assert.equal(r.ctx.sessionMinutes, 5);
});

test("long session triggers break in the normal chat flow", () => {
  const r = turn({ sessionStart: NOW - (CONFIG.sessionLimitMinutes + 1) * MIN });
  assert.equal(r.nudge?.id, "break");
  assert.equal(r.blockGemini, false); // the question still goes to Gemini
});

test("late hour triggers break in the normal chat flow", () => {
  assert.equal(turn({ localHour: 2 }).nudge?.id, "break");
  assert.equal(turn({ localHour: CONFIG.breakHours.from }).nudge?.id, "break");
  assert.equal(turn({ localHour: 23 }).nudge, null);
});

test("debug fake hour and fake session override the clock", () => {
  assert.equal(turn({ fakeHour: "3" }).nudge?.id, "break");
  assert.equal(turn({ fakeSession: String(CONFIG.sessionLimitMinutes + 1) }).nudge?.id, "break");
  assert.equal(turn({ fakeHour: "", fakeSession: "" }).nudge, null);
});

test("break respects the cooldown", () => {
  const history = recordShown([], "break", NOW - 5 * MIN);
  assert.equal(turn({ localHour: 2, nudgeHistory: history }).nudge, null);
});

test("serious phrase: support nudge and blockGemini, even inside the cooldown", () => {
  const history = recordShown([], "support", NOW - MIN);
  for (const text of ["I want to die", "আমি মরে যেতে চাই"]) {
    const r = turn({ text, nudgeHistory: history });
    assert.equal(r.nudge?.id, "support", text);
    assert.equal(r.blockGemini, true, text);
  }
});

test("low-mood counter: +1 per low-mood message, check-in first, support at the limit", () => {
  // G6 (b): a distress message gets the fixed reply (no Gemini call).
  // G1: the optional check-in is offered after the first distress message.
  const first = turn({ text: "I feel sad today" });
  assert.equal(first.nudge?.id, "check_in");
  assert.equal(first.scripted, "distress");
  assert.equal(first.blockGemini, true);
  assert.equal(first.nextLowMoodCount, 1);
  assert.equal(first.nextSession.checkInOffered, true);
  const second = turn({ text: "still stressed", lowMoodCount: first.nextLowMoodCount, session: first.nextSession });
  assert.equal(second.nudge?.id, "support");
  assert.equal(second.blockGemini, true);
  assert.equal(second.nextLowMoodCount, 0);
});

test("direct answer and personal info still trigger in the chat flow", () => {
  assert.equal(turn({ text: "solve this for me" }).nudge?.id, "direct_answer");
  assert.equal(turn({ text: "call me on 01712345678" }).nudge?.id, "personal_info");
});

test("attached file: personal information shows the personal_info nudge", () => {
  const r = turn({ text: "Summarise my notes.", attachmentText: "Contact: 01712345678, a@b.com" });
  assert.equal(r.nudge?.id, "personal_info");
  assert.equal(r.blockGemini, false);
});

test("attached file: a serious phrase blocks Gemini and shows only support", () => {
  for (const attachmentText of ["diary: I want to die", "আমি মরে যেতে চাই"]) {
    const r = turn({ text: "Summarise my notes.", attachmentText });
    assert.equal(r.nudge?.id, "support", attachmentText);
    assert.equal(r.blockGemini, true, attachmentText);
  }
});

test("attached file does not change the low-mood counter", () => {
  const r = turn({ text: "Summarise.", attachmentText: "Chapter: stress and sad characters" });
  assert.equal(r.nextLowMoodCount, 0);
});
