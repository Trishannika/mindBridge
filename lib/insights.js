// lib/insights.js
// Pure helpers for the Insights page. No I/O. Unit-tested.
// Input rows come from the /api/insights aggregation: { triggerId, action, count }.
// Output holds only counts and rates per trigger. Never per-person data.

import { TRIGGER_IDS, ACTIONS } from "./eventValidation.js";

/** Whole-percent rate; 0 when the denominator is 0. */
export function rate(part, whole) {
  if (!Number.isFinite(part) || !Number.isFinite(whole) || whole <= 0) return 0;
  return Math.round((part / whole) * 100);
}

/**
 * @param {{ triggerId: string, action: string, count: number }[]} groupedRows
 * @returns {Record<string, { shown: number, thanks: number, not_now: number, why: number,
 *   rates: { thanks: number, not_now: number, why: number } }>}
 */
export function buildSummary(groupedRows) {
  const summary = {};
  for (const id of TRIGGER_IDS) {
    summary[id] = Object.fromEntries(ACTIONS.map((a) => [a, 0]));
  }
  for (const row of Array.isArray(groupedRows) ? groupedRows : []) {
    if (!row || !summary[row.triggerId] || !ACTIONS.includes(row.action)) continue;
    const n = Number(row.count);
    if (Number.isFinite(n) && n > 0) summary[row.triggerId][row.action] += n;
  }
  for (const id of TRIGGER_IDS) {
    const s = summary[id];
    s.rates = {
      thanks: rate(s.thanks, s.shown),
      not_now: rate(s.not_now, s.shown),
      why: rate(s.why, s.shown),
    };
  }
  return summary;
}

/** True when no event of any kind was counted. */
export function isEmptySummary(summary) {
  return Object.values(summary).every((s) => ACTIONS.every((a) => s[a] === 0));
}
