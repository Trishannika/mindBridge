// Run with: node --test
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSummary, isEmptySummary, rate } from "./insights.js";

test("rates are whole percents of shown", () => {
  const s = buildSummary([
    { triggerId: "break", action: "shown", count: 3 },
    { triggerId: "break", action: "thanks", count: 1 },
    { triggerId: "break", action: "not_now", count: 2 },
    { triggerId: "break", action: "why", count: 0 },
  ]);
  assert.deepEqual(s.break, {
    shown: 3,
    thanks: 1,
    not_now: 2,
    why: 0,
    rates: { thanks: 33, not_now: 67, why: 0 },
  });
});

test("zero shown gives 0% rates, not NaN or Infinity", () => {
  const s = buildSummary([{ triggerId: "support", action: "thanks", count: 4 }]);
  assert.deepEqual(s.support.rates, { thanks: 0, not_now: 0, why: 0 });
  assert.equal(rate(5, 0), 0);
  assert.equal(rate(0, 0), 0);
});

test("every trigger is present, even with no rows", () => {
  const s = buildSummary([]);
  assert.deepEqual(Object.keys(s).sort(), ["break", "direct_answer", "personal_info", "support"]);
  assert.equal(isEmptySummary(s), true);
  assert.equal(isEmptySummary(buildSummary([{ triggerId: "break", action: "shown", count: 1 }])), false);
});

test("unknown triggers, actions and bad counts are ignored", () => {
  const s = buildSummary([
    { triggerId: "other", action: "shown", count: 9 },
    { triggerId: "break", action: "clicked", count: 9 },
    { triggerId: "break", action: "shown", count: "x" },
    null,
  ]);
  assert.equal(isEmptySummary(s), true);
  assert.deepEqual(buildSummary(null).break.shown, 0);
});

test("duplicate rows are added together", () => {
  const s = buildSummary([
    { triggerId: "direct_answer", action: "shown", count: 2 },
    { triggerId: "direct_answer", action: "shown", count: 2 },
    { triggerId: "direct_answer", action: "why", count: 1 },
  ]);
  assert.equal(s.direct_answer.shown, 4);
  assert.equal(s.direct_answer.rates.why, 25);
});
