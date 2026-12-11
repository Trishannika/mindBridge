// Run with: node --test
import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluate, recordShown, inCooldown } from "./rules.js";
import { triggers, CONFIG } from "./triggers.js";
import { detectPersonalInfo, sanitize } from "./sanitizer.js";
import { nudgeTexts } from "../data/nudgeTexts.js";

const NOW = Date.UTC(2026, 0, 1, 12, 0, 0);
const MIN = 60 * 1000;

// Neutral context: daytime, short session, no low mood.
function ctx(over = {}) {
  return { message: "hello", hour: 14, sessionMinutes: 5, lowMoodCount: 0, now: NOW, ...over };
}

test("neutral message gives no nudge", () => {
  assert.equal(evaluate(ctx(), []), null);
});

test("direct_answer: English and Bangla keywords", () => {
  for (const message of ["Can you solve this?", "do my assignment please", "write my essay", "এই অংকের উত্তর দাও", "রচনাটা লিখে দাও"]) {
    assert.equal(evaluate(ctx({ message }), [])?.id, "direct_answer", message);
  }
});

test("late_night: inside the late-night hours (12 AM to 4:59 AM)", () => {
  assert.equal(evaluate(ctx({ hour: CONFIG.lateNightHours.from }), [])?.id, "late_night");
  assert.equal(evaluate(ctx({ hour: CONFIG.lateNightHours.to }), [])?.id, "late_night");
});

test("late_night: not outside the late-night hours", () => {
  assert.equal(evaluate(ctx({ hour: 23 }), []), null);
  assert.equal(evaluate(ctx({ hour: CONFIG.lateNightHours.to + 1 }), []), null);
});

test("break: session longer than the limit", () => {
  assert.equal(evaluate(ctx({ sessionMinutes: CONFIG.sessionLimitMinutes }), []), null);
  assert.equal(evaluate(ctx({ sessionMinutes: CONFIG.sessionLimitMinutes + 1 }), [])?.id, "break");
});

test("personal_info: phone, email, long number, Bangla digits", () => {
  for (const message of ["call me 01712345678", "+8801712345678", "mail a.b@example.com", "id 12345678", "নম্বর ০১৭১২৩৪৫৬৭৮"]) {
    assert.equal(evaluate(ctx({ message }), [])?.id, "personal_info", message);
  }
  assert.equal(detectPersonalInfo("room 1234"), false);
});

test("sanitize masks personal info", () => {
  assert.equal(sanitize("call 01712345678 or a@b.com, id 123456789"), "call [phone] or [email], id [number]");
  assert.equal(sanitize("+8801712-345678"), "[phone]");
  assert.equal(sanitize("nothing here"), "nothing here");
});

test("support: low-mood count reaches the limit (distress message, check-in already offered)", () => {
  const session = { directAnswerCount: 0, checkInOffered: true, supportSnoozed: false };
  const message = "I feel so stressed";
  assert.deepEqual(evaluate(ctx({ message, session, lowMoodCount: CONFIG.lowMoodLimit - 1 }), []), {
    id: null,
    blockGemini: true,
    scripted: "distress",
  });
  const r = evaluate(ctx({ message, session, lowMoodCount: CONFIG.lowMoodLimit }), []);
  assert.deepEqual(r, { id: "support", blockGemini: true, scripted: "distress" });
  // G5: a plain study question never gets the support card, whatever the count.
  assert.equal(evaluate(ctx({ lowMoodCount: CONFIG.lowMoodLimit }), []), null);
});

test("support: serious phrase has priority, blocks Gemini, ignores cooldown", () => {
  const history = recordShown([], "support", NOW - MIN);
  for (const message of ["I want to die", "আমি মরে যেতে চাই"]) {
    assert.deepEqual(
      evaluate(ctx({ message, hour: 3 }), history),
      { id: "support", blockGemini: true, safety: { category: "self_harm_intent", sub: null } },
      message,
    );
  }
});

test("only one nudge when several triggers match", () => {
  const r = evaluate(ctx({ message: "solve this, my number is 01712345678", hour: 3 }), []);
  assert.equal(r?.id, "personal_info");
});

test("cooldown: same trigger is skipped inside the window, shown after it", () => {
  const trigger = triggers.find((t) => t.id === "direct_answer");
  const message = "solve this";
  const history = recordShown([], "direct_answer", NOW - (trigger.cooldownMinutes - 1) * MIN);
  assert.equal(inCooldown(trigger, history, NOW), true);
  assert.equal(evaluate(ctx({ message }), history), null);

  const old = recordShown([], "direct_answer", NOW - trigger.cooldownMinutes * MIN);
  assert.equal(evaluate(ctx({ message }), old)?.id, "direct_answer");
});

test("cooldown on one trigger lets the next trigger through", () => {
  const history = recordShown([], "direct_answer", NOW);
  assert.equal(evaluate(ctx({ message: "solve this", hour: 3 }), history)?.id, "late_night");
});

test("recordShown does not change the old history", () => {
  const h = [];
  const h2 = recordShown(h, "break", NOW);
  assert.equal(h.length, 0);
  assert.equal(h2.length, 1);
});

test("every trigger has bn, en and why texts", () => {
  for (const t of triggers) {
    const e = nudgeTexts[t.id];
    assert.ok(e, `missing texts for ${t.id}`);
    assert.ok(e.bn && e.en && e.why?.bn && e.why?.en, `incomplete texts for ${t.id}`);
  }
});
