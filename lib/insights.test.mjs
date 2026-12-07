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
  assert.deepEqual(Object.keys(s).sort(), ["break", "check_in", "diagnosis_request", "direct_answer", "direct_answer_repeat", "emotional_reliance", "help_request", "medicine_question", "personal_info", "support"]);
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

// ---- Insights v2 helpers ----
import {
  buildDailySeries,
  buildFunnel,
  overallStats,
  parseDays,
  smallSample,
  splitGrouped,
  summaryCsv,
  windowDays,
} from "./insights.js";

test("parseDays: only 7, 14, 30; default 14", () => {
  assert.equal(parseDays(null), 14);
  assert.equal(parseDays(""), 14);
  assert.equal(parseDays("7"), 7);
  assert.equal(parseDays("30"), 30);
  for (const bad of ["5", "31", "14.0", "-7", "7d", "1e1", "007"]) assert.equal(parseDays(bad), null, bad);
});

test("windowDays: last N Dhaka calendar days, oldest first", () => {
  // 2026-12-07 20:00 UTC is already 2026-12-08 in Dhaka (UTC+6).
  const keys = windowDays(3, new Date(Date.UTC(2026, 11, 7, 20)));
  assert.deepEqual(keys, ["2026-12-06", "2026-12-07", "2026-12-08"]);
  assert.deepEqual(windowDays(2, new Date(Date.UTC(2026, 2, 1, 0))), ["2026-02-28", "2026-03-01"]);
});

test("buildDailySeries fills missing days with zeros and ignores unknown rows", () => {
  const keys = ["2026-12-05", "2026-12-06", "2026-12-07"];
  const series = buildDailySeries(
    [
      { day: "2026-12-06", action: "shown", count: 4 },
      { day: "2026-12-06", action: "thanks", count: 1 },
      { day: "2026-12-06", action: "shown", count: 1 },
      { day: "2026-11-01", action: "shown", count: 9 }, // outside window
      { day: "2026-12-07", action: "hacked", count: 9 },
      { day: "2026-12-07", action: "why", count: -3 },
    ],
    keys,
  );
  assert.deepEqual(series, [
    { day: "2026-12-05", shown: 0, thanks: 0, not_now: 0, why: 0 },
    { day: "2026-12-06", shown: 5, thanks: 1, not_now: 0, why: 0 },
    { day: "2026-12-07", shown: 0, thanks: 0, not_now: 0, why: 0 },
  ]);
  assert.equal(buildDailySeries(null, keys).length, 3);
});

test("splitGrouped keeps only counts inside the window", () => {
  const out = splitGrouped(
    [
      { _id: { day: "2026-12-07", triggerId: "break", action: "shown" }, count: 2, sessionId: "x" },
      { _id: { day: "2026-12-06", triggerId: "break", action: "shown" }, count: 3 },
      { _id: { day: "2026-12-01", triggerId: "break", action: "shown" }, count: 50 },
      { _id: { day: "2026-12-07", triggerId: "evil", action: "shown" }, count: 5 },
    ],
    ["2026-12-06", "2026-12-07"],
  );
  assert.deepEqual(out.rows, [{ triggerId: "break", action: "shown", count: 5 }]);
  assert.deepEqual(out.daily.sort((a, b) => a.day.localeCompare(b.day)), [
    { day: "2026-12-06", action: "shown", count: 3 },
    { day: "2026-12-07", action: "shown", count: 2 },
  ]);
  assert.ok(!JSON.stringify(out).includes("sessionId"));
});

test("buildFunnel: counts, rates and no-choice; zero shown is safe", () => {
  assert.deepEqual(buildFunnel({ shown: 20, thanks: 5, not_now: 10, why: 4 }), {
    shown: 20,
    thanks: { count: 5, rate: 25 },
    not_now: { count: 10, rate: 50 },
    why: { count: 4, rate: 20 },
    no_choice: { count: 5, rate: 25 },
    smallSample: false,
  });
  const zero = buildFunnel({ shown: 0, thanks: 0, not_now: 0, why: 0 });
  assert.equal(zero.thanks.rate, 0);
  assert.equal(zero.no_choice.count, 0);
  assert.equal(zero.smallSample, true);
});

test("smallSample is true below 10 shown", () => {
  assert.equal(smallSample(0), true);
  assert.equal(smallSample(9), true);
  assert.equal(smallSample(10), false);
  assert.equal(smallSample(undefined), true);
});

test("overallStats with zero data: no NaN, no winners", () => {
  const stats = overallStats(buildSummary([]));
  assert.deepEqual(stats, { totalShown: 0, thanksRate: 0, smallSample: true, mostAccepted: null, mostDismissed: null });
});

test("overallStats picks top rates and prefers triggers with enough events", () => {
  const summary = buildSummary([
    { triggerId: "break", action: "shown", count: 20 },
    { triggerId: "break", action: "thanks", count: 10 },
    { triggerId: "break", action: "not_now", count: 2 },
    { triggerId: "support", action: "shown", count: 3 }, // tiny sample, 100% thanks
    { triggerId: "support", action: "thanks", count: 3 },
    { triggerId: "personal_info", action: "shown", count: 10 },
    { triggerId: "personal_info", action: "not_now", count: 6 },
  ]);
  const stats = overallStats(summary);
  assert.equal(stats.totalShown, 33);
  assert.equal(stats.thanksRate, 39);
  assert.deepEqual(stats.mostAccepted, { triggerId: "break", rate: 50, shown: 20, smallSample: false });
  assert.deepEqual(stats.mostDismissed, { triggerId: "personal_info", rate: 60, shown: 10, smallSample: false });
});

test("summaryCsv contains only aggregated numbers", () => {
  const summary = buildSummary([{ triggerId: "break", action: "shown", count: 2 }]);
  const csv = summaryCsv({ dataset: "synthetic", days: 7, summary, series: [{ day: "2026-12-07", shown: 2, thanks: 0, not_now: 0, why: 0 }], names: { break: 'Take a "break", now' } });
  assert.match(csv, /^dataset,synthetic\nrange_days,7\n/);
  assert.match(csv, /break,"Take a ""break"", now",2,0,0,0,0,0,0,yes/);
  assert.match(csv, /2026-12-07,2,0,0,0\n$/);
});
