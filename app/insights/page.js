"use client";

// app/insights/page.js
// Aggregated nudge statistics. Data comes only from /api/insights, which
// returns counts per trigger and action and per day, never raw events or
// session ids. Two datasets: "synthetic" (fictional demo events, always
// labelled) and "optin" (anonymous events from users who turned on sharing).
// Range: last 7 / 14 / 30 days (Bangladesh calendar days).
// The CSV download is built in the browser from the numbers on this page.

import { Skeleton } from "../../components/Skeleton.js";
import { useCallback, useEffect, useId, useState } from "react";
import { Download } from "lucide-react";
import { useAppState } from "../../components/appStore.js";
import PageContainer, { card } from "../../components/PageContainer.js";
import {
  DEFAULT_DAYS,
  RANGE_DAYS,
  buildDailySeries,
  buildFunnel,
  buildSummary,
  isEmptySummary,
  overallStats,
  summaryCsv,
  windowDays,
} from "../../lib/insights.js";
import { TRIGGER_IDS } from "../../lib/eventValidation.js";
import { triggers } from "../../lib/triggers.js";
import { nudgeTexts } from "../../data/nudgeTexts.js";

const TEXT = {
  en: {
    title: "Insights",
    intro:
      "How often each nudge appeared and which button people pressed. Counts only.",
    dataset: "Dataset",
    synthetic: "Demo data",
    optin: "Opt-in data",
    range: "Time range",
    rangeLabel: (d) => `${d} days`,
    bannerSynthetic:
      "Demo data: fictional events used to demonstrate this dashboard. Not real students, not real results.",
    bannerOptin: "Anonymous events from users who opted in",
    optinNote:
      "Anonymous events from people who turned the switch on. Not a research result.",
    loading: "Loading…",
    error: "Could not load statistics right now.",
    unavailable: "The database could not be reached, so no data is shown.",
    retry: "Try again",
    empty: "No events yet for this dataset in this time range.",
    emptySynthetic: "Create fictional events with the seed script:",
    perNudge: "Per nudge",
    emptyOptin:
      "Events appear here only when users turn on sharing in Settings.",
    kpiShown: "Nudges shown",
    kpiThanks: "Thanks rate",
    kpiAccepted: "Most accepted",
    kpiDismissed: "Most dismissed",
    ofShownThanks: (r) => `${r}% thanks`,
    ofShownNotNow: (r) => `${r}% not now`,
    none: "–",
    tooFew: "Too few events to interpret",
    chartTitle: "Nudges shown per day",
    chartLabel: (n, d) =>
      `Bar chart: nudges shown per day over the last ${d} days, ${n} in total.`,
    perDay: (day, n) => `${day}: ${n} shown`,
    shown: "Shown",
    thanks: "Thanks",
    not_now: "Not now",
    why: "Why did I see this?",
    no_choice: "No choice",
    guideline: "Guideline",
    howTitle: "How to read this",
    how: [
      ["Shown", "a nudge card appeared under a reply."],
      ["Thanks", "the person pressed “Thanks”."],
      ["Not now", "the person pressed “Not now”."],
      [
        "Why",
        "the person opened “Why did I see this?”. This can happen before another choice.",
      ],
      ["No choice", "shown, but neither Thanks nor Not now was pressed."],
    ],
    howFoot: "Counts only. No chat text is stored.",
    csv: "Download summary (CSV)",
    csvNote: "Made in your browser from the numbers on this page.",
    triggers: {
      direct_answer: "Direct answer request",
      break: "Take a break",
      personal_info: "Personal information",
      support: "Support",
      check_in: "Optional check-in",
      direct_answer_repeat: "Repeated direct answers",
      help_request: "Help request",
      emotional_reliance: "Reliance on the chatbot",
      medicine_question: "Medicine question",
      diagnosis_request: "Diagnosis question",
    },
  },
  bn: {
    title: "ইনসাইটস",
    intro: "প্রতিটি নাজ কতবার এসেছে আর কোন বোতাম চাপা হয়েছে। শুধু সংখ্যা।",
    dataset: "ডেটাসেট",
    synthetic: "ডেমো ডেটা",
    optin: "সম্মতিপ্রাপ্ত ডেটা",
    range: "সময়সীমা",
    rangeLabel: (d) => `${d.toLocaleString("bn-BD")} দিন`,
    bannerSynthetic:
      "ডেমো ডেটা: এই ড্যাশবোর্ড দেখানোর জন্য কাল্পনিক ইভেন্ট। আসল শিক্ষার্থী নয়, আসল ফলাফল নয়।",
    bannerOptin: "যাঁরা শেয়ার করতে সম্মতি দিয়েছেন তাঁদের নামহীন ইভেন্ট",
    optinNote:
      "যাঁরা সুইচ চালু করেছেন তাঁদের নামহীন ইভেন্ট। এটি কোনো গবেষণার ফলাফল নয়।",
    loading: "লোড হচ্ছে…",
    error: "এখন পরিসংখ্যান লোড করা গেল না।",
    unavailable: "ডেটাবেসে পৌঁছানো যায়নি, তাই কোনো ডেটা দেখানো হচ্ছে না।",
    retry: "আবার চেষ্টা করো",
    empty: "এই সময়সীমায় এই ডেটাসেটে এখনও কোনো ইভেন্ট নেই।",
    emptySynthetic: "সিড স্ক্রিপ্ট দিয়ে কাল্পনিক ইভেন্ট তৈরি করো:",
    perNudge: "প্রতিটি নাজ",
    emptyOptin: "ব্যবহারকারীরা সেটিংসে শেয়ার চালু করলেই এখানে ইভেন্ট দেখা যাবে।",
    kpiShown: "দেখানো নাজ",
    kpiThanks: "ধন্যবাদের হার",
    kpiAccepted: "সবচেয়ে গৃহীত",
    kpiDismissed: "সবচেয়ে বেশি এড়ানো",
    ofShownThanks: (r) => `${r}% ধন্যবাদ`,
    ofShownNotNow: (r) => `${r}% এখন না`,
    none: "–",
    tooFew: "ব্যাখ্যা করার মতো যথেষ্ট ইভেন্ট নেই",
    chartTitle: "প্রতিদিন দেখানো নাজ",
    chartLabel: (n, d) =>
      `বার চার্ট: গত ${d} দিনে প্রতিদিন দেখানো নাজ, মোট ${n}।`,
    perDay: (day, n) => `${day}: ${n} বার দেখানো`,
    shown: "দেখানো হয়েছে",
    thanks: "ধন্যবাদ",
    not_now: "এখন না",
    why: "এটা কেন দেখলাম?",
    no_choice: "কোনো বাছাই নেই",
    guideline: "নির্দেশিকা",
    howTitle: "কীভাবে পড়বে",
    how: [
      ["দেখানো", "উত্তরের নিচে একটি নাজ কার্ড এসেছে।"],
      ["ধন্যবাদ", "ব্যবহারকারী “ধন্যবাদ” চেপেছেন।"],
      ["এখন না", "ব্যবহারকারী “এখন না” চেপেছেন।"],
      [
        "কেন",
        "ব্যবহারকারী “এটা কেন দেখলাম?” খুলেছেন। এটি অন্য বাছাইয়ের আগেও হতে পারে।",
      ],
      ["কোনো বাছাই নেই", "দেখানো হয়েছে, কিন্তু ধন্যবাদ বা এখন না চাপা হয়নি।"],
    ],
    howFoot: "শুধু সংখ্যা। কোনো চ্যাটের লেখা সংরক্ষণ করা হয় না।",
    csv: "সারাংশ ডাউনলোড করো (CSV)",
    csvNote: "এই পাতার সংখ্যা থেকে তোমার ব্রাউজারেই তৈরি।",
    triggers: {
      direct_answer: "সরাসরি উত্তর চাওয়া",
      break: "বিরতি নাও",
      personal_info: "ব্যক্তিগত তথ্য",
      support: "সাহায্য",
      check_in: "ঐচ্ছিক চেক-ইন",
      direct_answer_repeat: "বারবার সরাসরি উত্তর",
      help_request: "সাহায্য চাওয়া",
      emotional_reliance: "চ্যাটবটের ওপর নির্ভরতা",
      medicine_question: "ওষুধ নিয়ে প্রশ্ন",
      diagnosis_request: "রোগ নির্ণয়ের প্রশ্ন",
    },
  },
};

const GUIDELINE = Object.fromEntries(
  triggers.map((tr) => [tr.id, tr.guideline]),
);

async function fetchData(dataset, days) {
  const res = await fetch(`/api/insights?dataset=${dataset}&days=${days}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error("bad status");
  const data = await res.json();
  if (!Array.isArray(data?.rows) || !Array.isArray(data?.daily))
    throw new Error("bad body");
  return data;
}

function formatDay(key, lang) {
  const [y, m, d] = key.split("-").map(Number);
  return new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

function Segmented({ label, options, value, onChange }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex gap-1 rounded-control bg-subtle p-0.5"
    >
      {options.map(({ value: v, label: l }) => (
        <button
          key={v}
          type="button"
          onClick={() => onChange(v)}
          aria-pressed={value === v}
          className={`inline-flex h-7 items-center rounded-[6px] px-3 text-caption font-medium tabular-nums transition-colors ${
            value === v
              ? "bg-surface text-fg shadow-sm"
              : "text-muted hover:text-fg"
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

export default function InsightsPage() {
  const { lang } = useAppState();
  const t = TEXT[lang] ?? TEXT.en;
  const [dataset, setDataset] = useState("synthetic");
  const [days, setDays] = useState(DEFAULT_DAYS);
  const [result, setResult] = useState({ status: "loading" });

  const load = useCallback((ds, d) => {
    let cancelled = false;
    fetchData(ds, d)
      .then((data) => {
        if (cancelled) return;
        const summary = buildSummary(data.rows);
        // The server's window is reused so the chart days match the counts.
        const keys = windowDays(d);
        setResult({
          status: "ok",
          unavailable: data.unavailable === true,
          summary,
          stats: overallStats(summary),
          series: buildDailySeries(data.daily, keys),
        });
      })
      .catch(() => !cancelled && setResult({ status: "error" }));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => load(dataset, days), [dataset, days, load]);

  function choose(nextDataset, nextDays) {
    if (nextDataset === dataset && nextDays === days) return;
    setResult({ status: "loading" });
    setDataset(nextDataset);
    setDays(nextDays);
  }

  function retry() {
    setResult({ status: "loading" });
    load(dataset, days);
  }

  function downloadCsv() {
    if (result.status !== "ok") return;
    const csv = summaryCsv({
      dataset,
      days,
      summary: result.summary,
      series: result.series,
      names: TEXT.en.triggers,
    });
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `mindvero-insights-${dataset}-${days}d.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const synthetic = dataset === "synthetic";
  const ok = result.status === "ok";
  const empty = ok && isEmptySummary(result.summary);

  return (
    <PageContainer title={t.title} intro={t.intro}>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <Segmented
          label={t.dataset}
          value={dataset}
          onChange={(v) => choose(v, days)}
          options={[
            { value: "synthetic", label: t.synthetic },
            { value: "optin", label: t.optin },
          ]}
        />
        <Segmented
          label={t.range}
          value={days}
          onChange={(v) => choose(dataset, v)}
          options={RANGE_DAYS.map((d) => ({
            value: d,
            label: t.rangeLabel(d),
          }))}
        />
        {ok && !empty && (
          <button
            type="button"
            onClick={downloadCsv}
            title={t.csvNote}
            className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-control border border-line bg-surface px-3 text-label font-medium transition-colors hover:bg-subtle"
          >
            <Download
              className="h-4 w-4 text-muted"
              strokeWidth={1.75}
              aria-hidden
            />
            {t.csv}
          </button>
        )}
      </div>

      {/* Dataset banner: the synthetic one always says it is fictional. */}
      <div
        className={`mt-4 rounded-card border px-4 py-3 text-item ${
          synthetic
            ? "border-amber-300 bg-amber-50 font-medium text-amber-950 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100"
            : "border-line bg-subtle text-fg"
        }`}
      >
        <p className={synthetic ? "" : "font-medium"}>
          {synthetic ? t.bannerSynthetic : t.bannerOptin}
        </p>
        {!synthetic && <p className="mt-0.5 text-muted">{t.optinNote}</p>}
      </div>

      <section
        aria-live="polite"
        aria-busy={result.status === "loading"}
        className="mt-6"
      >
        {result.status === "loading" && (
          <div>
            <p className="sr-only">{t.loading}</p>
            <div className="grid gap-3 sm:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-20 rounded-card" />
              ))}
            </div>
            <Skeleton className="mt-4 h-48 rounded-card" />
          </div>
        )}

        {result.status === "error" && (
          <div className={`p-4 text-item ${card}`}>
            <p>{t.error}</p>
            <button
              type="button"
              onClick={retry}
              className="mt-2 inline-flex h-8 items-center rounded-control border border-line bg-surface px-3 text-label font-medium hover:bg-subtle"
            >
              {t.retry}
            </button>
          </div>
        )}

        {empty && (
          <div className="rounded-card border border-dashed border-line p-6 text-center text-item">
            <p className="font-medium">
              {result.unavailable ? t.unavailable : t.empty}
            </p>
            <p className="mt-1 text-muted">
              {synthetic ? (
                <>
                  {t.emptySynthetic}{" "}
                  <code className="rounded-[4px] bg-subtle px-1.5 py-0.5 font-mono text-[0.875em] text-fg">
                    node scripts/seed-demo-events.mjs
                  </code>
                </>
              ) : (
                t.emptyOptin
              )}
            </p>
            {result.unavailable && (
              <button
                type="button"
                onClick={retry}
                className="mt-3 inline-flex h-8 items-center rounded-control border border-line bg-surface px-3 text-label font-medium hover:bg-subtle"
              >
                {t.retry}
              </button>
            )}
          </div>
        )}

        {ok && !empty && (
          <>
            <Kpis stats={result.stats} t={t} />
            <DailyChart
              series={result.series}
              days={days}
              total={result.stats.totalShown}
              t={t}
              lang={lang}
            />
            <h2 className="section-label mt-8">{t.perNudge}</h2>
            <ul className="mt-2 grid gap-4 sm:grid-cols-2">
              {TRIGGER_IDS.map((id) => (
                <TriggerCard
                  key={id}
                  id={id}
                  s={result.summary[id]}
                  t={t}
                  lang={lang}
                />
              ))}
            </ul>
          </>
        )}

        {result.status !== "loading" && <HowToRead t={t} />}
      </section>
    </PageContainer>
  );
}

function Kpis({ stats, t }) {
  const items = [
    {
      label: t.kpiShown,
      value: stats.totalShown.toLocaleString(),
      note: stats.smallSample ? t.tooFew : null,
    },
    {
      label: t.kpiThanks,
      value: stats.totalShown > 0 ? `${stats.thanksRate}%` : t.none,
      note: stats.smallSample ? t.tooFew : null,
    },
    {
      label: t.kpiAccepted,
      name: true,
      value: stats.mostAccepted
        ? t.triggers[stats.mostAccepted.triggerId]
        : t.none,
      note: stats.mostAccepted
        ? `${t.ofShownThanks(stats.mostAccepted.rate)}${stats.mostAccepted.smallSample ? ` · ${t.tooFew}` : ""}`
        : null,
    },
    {
      label: t.kpiDismissed,
      name: true,
      value: stats.mostDismissed
        ? t.triggers[stats.mostDismissed.triggerId]
        : t.none,
      note: stats.mostDismissed
        ? `${t.ofShownNotNow(stats.mostDismissed.rate)}${stats.mostDismissed.smallSample ? ` · ${t.tooFew}` : ""}`
        : null,
    },
  ];
  return (
    <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((k) => (
        <div key={k.label} className={`p-4 ${card}`}>
          <dt className="section-label">{k.label}</dt>
          <dd
            className={`mt-1.5 font-semibold ${
              k.name && k.value !== t.none
                ? "text-heading leading-snug"
                : "text-title tabular-nums"
            }`}
          >
            {k.value}
          </dd>
          {k.note && (
            <dd className="mt-0.5 text-caption text-muted">{k.note}</dd>
          )}
        </div>
      ))}
    </dl>
  );
}

/** Upper axis value: a round number at least 4, so ticks 0 / half / max are whole. */
function niceMax(n) {
  if (n <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(n));
  for (const m of [1, 2, 2.5, 5, 10]) {
    const v = m * step;
    if (v >= n && Number.isInteger(v / 2)) return v;
  }
  return Math.ceil(n / 2) * 2;
}

function DailyChart({ series, days, total, t, lang }) {
  const [active, setActive] = useState(null);
  const titleId = useId();
  const W = 720;
  const H = 220;
  const pad = { l: 36, r: 8, t: 12, b: 28 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;
  const max = niceMax(Math.max(0, ...series.map((d) => d.shown)));
  const slot = innerW / series.length;
  const barW = Math.max(4, Math.min(28, slot * 0.62));
  const labelEvery = days <= 7 ? 1 : days <= 14 ? 2 : 5;
  const y = (v) => pad.t + innerH - (v / max) * innerH;
  const point = active !== null ? series[active] : null;

  return (
    <figure className={`mt-4 p-4 ${card}`}>
      <figcaption id={titleId} className="section-label">
        {t.chartTitle}
      </figcaption>
      {/* On narrow screens the chart keeps a readable size and scrolls sideways. */}
      <div className="-mx-1 mt-3 overflow-x-auto px-1">
        <div className="relative min-w-[560px]">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="block h-auto w-full"
            role="group"
            aria-label={t.chartLabel(total, days)}
            onMouseLeave={() => setActive(null)}
          >
            {[0, max / 2, max].map((v) => (
              <g key={v}>
                <line
                  x1={pad.l}
                  x2={W - pad.r}
                  y1={y(v)}
                  y2={y(v)}
                  stroke="var(--border)"
                  strokeWidth="1"
                />
                <text
                  x={pad.l - 8}
                  y={y(v)}
                  dy="0.32em"
                  textAnchor="end"
                  fontSize="11"
                  fill="var(--muted)"
                  className="tabular-nums"
                >
                  {v}
                </text>
              </g>
            ))}
            {series.map((d, i) => {
              const cx = pad.l + slot * i + slot / 2;
              const h = (d.shown / max) * innerH;
              const showLabel =
                i % labelEvery === (series.length - 1) % labelEvery;
              return (
                <g key={d.day}>
                  <rect
                    x={cx - barW / 2}
                    y={pad.t + innerH - h}
                    width={barW}
                    height={Math.max(0, h)}
                    rx="3"
                    fill="var(--accent)"
                    opacity={active === null || active === i ? 1 : 0.45}
                  />
                  {showLabel && (
                    <text
                      x={cx}
                      y={H - 8}
                      textAnchor="middle"
                      fontSize="11"
                      fill="var(--muted)"
                    >
                      {formatDay(d.day, lang)}
                    </text>
                  )}
                  {/* Hover / focus target covering the whole column. */}
                  <rect
                    x={pad.l + slot * i}
                    y={pad.t}
                    width={slot}
                    height={innerH}
                    fill="transparent"
                    tabIndex={0}
                    role="img"
                    aria-label={t.perDay(formatDay(d.day, lang), d.shown)}
                    onMouseEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    onBlur={() => setActive(null)}
                    className="outline-none focus-visible:stroke-[var(--ring)] focus-visible:[stroke-width:2]"
                  />
                </g>
              );
            })}
          </svg>
          {point && (
            <div
              role="status"
              className="pointer-events-none absolute top-0 z-10 w-max max-w-[240px] -translate-x-1/2 rounded-control border border-line bg-surface px-2.5 py-1.5 text-caption shadow-md"
              style={{
                left: `${Math.min(80, Math.max(20, ((pad.l + slot * active + slot / 2) / W) * 100))}%`,
              }}
            >
              <p className="font-medium text-fg">
                {formatDay(point.day, lang)}
              </p>
              <p className="tabular-nums text-muted">
                {t.shown}: <span className="text-fg">{point.shown}</span> ·{" "}
                {t.thanks}: {point.thanks} · {t.not_now}: {point.not_now} ·{" "}
                {t.why}: {point.why}
              </p>
            </div>
          )}
        </div>
      </div>
    </figure>
  );
}

function TriggerCard({ id, s, t, lang }) {
  const f = buildFunnel(s);
  const survey = nudgeTexts[id]?.why?.[lang] ?? nudgeTexts[id]?.why?.en;
  const rows = ["thanks", "not_now", "why", "no_choice"];
  return (
    <li className={`flex flex-col p-4 ${card}`}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-body font-semibold">{t.triggers[id] ?? id}</h3>
        <span className="shrink-0 rounded-full border border-line px-2 text-caption font-medium leading-5 text-muted">
          {t.guideline} {GUIDELINE[id]}
        </span>
      </div>
      {survey && <p className="mt-1 text-caption text-muted">{survey}</p>}

      <div className="mt-3 flex items-baseline justify-between gap-2 text-item">
        <span>{t.shown}</span>
        <span className="font-semibold tabular-nums">{f.shown}</span>
      </div>
      <div
        aria-hidden="true"
        className="mt-1.5 h-1.5 w-full rounded-full bg-accent/30"
      />

      <dl className="mt-3 flex flex-col gap-2.5">
        {rows.map((action) => (
          <div key={action}>
            <div className="flex justify-between gap-2 text-item">
              <dt className={action === "no_choice" ? "text-muted" : ""}>
                {t[action]}
              </dt>
              <dd className="tabular-nums">
                {f[action].count}{" "}
                <span className="text-muted">({f[action].rate}%)</span>
              </dd>
            </div>
            <div
              aria-hidden="true"
              className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-subtle"
            >
              <div
                className={`h-full rounded-full ${action === "no_choice" ? "bg-muted/50" : "bg-accent"}`}
                style={{ width: `${Math.min(100, f[action].rate)}%` }}
              />
            </div>
          </div>
        ))}
      </dl>

      {f.smallSample && (
        <p className="mt-3 self-start rounded-full bg-subtle px-2.5 text-caption font-medium leading-6 text-muted">
          {t.tooFew}
        </p>
      )}
    </li>
  );
}

function HowToRead({ t }) {
  return (
    <aside className="mt-8 rounded-card border border-line bg-subtle p-4 text-item">
      <h2 className="section-label">{t.howTitle}</h2>
      <dl className="mt-2 grid gap-x-4 gap-y-1 sm:grid-cols-[auto_1fr]">
        {t.how.map(([term, def]) => (
          <div key={term} className="contents">
            <dt className="font-medium">{term}</dt>
            <dd className="text-muted">{def}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 font-medium">{t.howFoot}</p>
    </aside>
  );
}
