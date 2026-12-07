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

// ---------------------------------------------------------------------------
// Time range, daily series, funnel and overall figures (Insights v2).
// Days are calendar days in Bangladesh time, the study's setting.

export const INSIGHTS_TIME_ZONE = "Asia/Dhaka";
export const RANGE_DAYS = Object.freeze([7, 14, 30]);
export const DEFAULT_DAYS = 14;
/** Below this many "shown" events a rate is not interpreted. */
export const SMALL_SAMPLE = 10;

/**
 * Validates the ?days= query value. Missing -> 14. Anything but 7, 14, 30 -> null.
 * @param {string | null} raw
 */
export function parseDays(raw) {
  if (raw === null || raw === undefined || raw === "") return DEFAULT_DAYS;
  if (!/^\d{1,2}$/.test(raw)) return null;
  const n = Number(raw);
  return RANGE_DAYS.includes(n) ? n : null;
}

/** "YYYY-MM-DD" of a date in the given time zone. */
export function dayKey(date, timeZone = INSIGHTS_TIME_ZONE) {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

/** The last `days` day keys, oldest first, ending with the day of `end`. */
export function windowDays(days, end = new Date(), timeZone = INSIGHTS_TIME_ZONE) {
  const [y, m, d] = dayKey(end, timeZone).split("-").map(Number);
  const keys = [];
  for (let i = days - 1; i >= 0; i--) {
    keys.push(new Date(Date.UTC(y, m - 1, d - i)).toISOString().slice(0, 10));
  }
  return keys;
}

/**
 * Splits grouped aggregation results ({ _id: { day, triggerId, action }, count })
 * into per-trigger rows and per-day rows, keeping only known ids/actions and
 * days inside the window. Copies nothing but counts.
 * @returns {{ rows: { triggerId, action, count }[], daily: { day, action, count }[] }}
 */
export function splitGrouped(grouped, dayKeys) {
  const inWindow = new Set(dayKeys);
  const byTrigger = new Map();
  const byDay = new Map();
  for (const g of Array.isArray(grouped) ? grouped : []) {
    const { day, triggerId, action } = g?._id ?? {};
    const n = Number(g?.count);
    if (!inWindow.has(day) || !TRIGGER_IDS.includes(triggerId) || !ACTIONS.includes(action)) continue;
    if (!Number.isFinite(n) || n <= 0) continue;
    const tk = `${triggerId}|${action}`;
    byTrigger.set(tk, (byTrigger.get(tk) ?? 0) + n);
    const dk = `${day}|${action}`;
    byDay.set(dk, (byDay.get(dk) ?? 0) + n);
  }
  return {
    rows: [...byTrigger].map(([k, count]) => {
      const [triggerId, action] = k.split("|");
      return { triggerId, action, count };
    }),
    daily: [...byDay].map(([k, count]) => {
      const [day, action] = k.split("|");
      return { day, action, count };
    }),
  };
}

/**
 * Daily series for the chart: one entry per day of the window (oldest first),
 * missing days filled with zeros.
 * @param {{ day: string, action: string, count: number }[]} dailyRows
 * @param {string[]} dayKeys from windowDays()
 * @returns {{ day: string, shown: number, thanks: number, not_now: number, why: number }[]}
 */
export function buildDailySeries(dailyRows, dayKeys) {
  const series = dayKeys.map((day) => ({ day, ...Object.fromEntries(ACTIONS.map((a) => [a, 0])) }));
  const index = new Map(series.map((s, i) => [s.day, i]));
  for (const row of Array.isArray(dailyRows) ? dailyRows : []) {
    const i = index.get(row?.day);
    const n = Number(row?.count);
    if (i === undefined || !ACTIONS.includes(row.action) || !Number.isFinite(n) || n <= 0) continue;
    series[i][row.action] += n;
  }
  return series;
}

/** True when there are too few "shown" events to interpret a rate. */
export function smallSample(shown) {
  return !(Number(shown) >= SMALL_SAMPLE);
}

/**
 * Funnel for one trigger: shown, then the three buttons, plus "no choice"
 * (shown but neither thanks nor not now). "Why" can come before another choice.
 * @param {{ shown: number, thanks: number, not_now: number, why: number }} s
 */
export function buildFunnel(s) {
  const shown = Math.max(0, Number(s?.shown) || 0);
  const step = (count) => ({ count, rate: rate(count, shown) });
  const thanks = Math.max(0, Number(s?.thanks) || 0);
  const notNow = Math.max(0, Number(s?.not_now) || 0);
  const why = Math.max(0, Number(s?.why) || 0);
  return {
    shown,
    thanks: step(thanks),
    not_now: step(notNow),
    why: step(why),
    no_choice: step(Math.max(0, shown - thanks - notNow)),
    smallSample: smallSample(shown),
  };
}

function pickTop(summary, action) {
  let best = null;
  for (const id of TRIGGER_IDS) {
    const s = summary?.[id];
    if (!s || !(s.shown > 0)) continue;
    const exact = s[action] / s.shown;
    // Prefer triggers with enough data; then the higher rate; then more events.
    const enough = !smallSample(s.shown);
    if (
      !best ||
      (enough && !best.enough) ||
      (enough === best.enough && (exact > best.exact || (exact === best.exact && s.shown > best.shown)))
    ) {
      best = { triggerId: id, rate: rate(s[action], s.shown), exact, shown: s.shown, enough };
    }
  }
  if (!best || best.exact === 0) return null;
  return { triggerId: best.triggerId, rate: best.rate, shown: best.shown, smallSample: !best.enough };
}

/**
 * Overall figures for the KPI cards. Safe with zero data (no NaN, nulls instead).
 * @param {ReturnType<typeof buildSummary>} summary
 */
export function overallStats(summary) {
  let shown = 0;
  let thanks = 0;
  for (const id of TRIGGER_IDS) {
    shown += summary?.[id]?.shown ?? 0;
    thanks += summary?.[id]?.thanks ?? 0;
  }
  return {
    totalShown: shown,
    thanksRate: rate(thanks, shown),
    smallSample: smallSample(shown),
    mostAccepted: pickTop(summary, "thanks"),
    mostDismissed: pickTop(summary, "not_now"),
  };
}

function csvCell(v) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/**
 * CSV of the aggregated numbers already on the page (no raw data).
 * @param {{ dataset: string, days: number, summary: object, series: object[], names?: Record<string,string> }} input
 */
export function summaryCsv({ dataset, days, summary, series, names = {} }) {
  const lines = [
    ["dataset", dataset],
    ["range_days", days],
    [],
    ["trigger", "name", "shown", "thanks", "not_now", "why", "thanks_rate_pct", "not_now_rate_pct", "why_rate_pct", "too_few_events"],
  ];
  for (const id of TRIGGER_IDS) {
    const s = summary[id];
    lines.push([id, names[id] ?? id, s.shown, s.thanks, s.not_now, s.why, s.rates.thanks, s.rates.not_now, s.rates.why, smallSample(s.shown) ? "yes" : "no"]);
  }
  lines.push([], ["day", "shown", "thanks", "not_now", "why"]);
  for (const d of series) lines.push([d.day, d.shown, d.thanks, d.not_now, d.why]);
  return `${lines.map((row) => row.map(csvCell).join(",")).join("\n")}\n`;
}
