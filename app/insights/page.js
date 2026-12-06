"use client";

// app/insights/page.js
// Aggregated nudge statistics. Data comes only from /api/insights, which
// returns counts per trigger and action, never raw events or session ids.
// Two datasets: "synthetic" (fictional demo events) and "optin" (anonymous
// events from users who turned on sharing). Rendered inside the shared layout.

import { useCallback, useEffect, useState } from "react";
import { useAppState } from "../../components/appStore.js";
import PageContainer, { card } from "../../components/PageContainer.js";
import { buildSummary, isEmptySummary } from "../../lib/insights.js";
import { TRIGGER_IDS } from "../../lib/eventValidation.js";

const TEXT = {
  en: {
    title: "Insights",
    intro: "How often each nudge appeared and which button people pressed. Counts only.",
    dataset: "Dataset",
    synthetic: "Demo data",
    optin: "Opt-in data",
    bannerSynthetic:
      "Demo data: fictional events used to demonstrate this dashboard. Not real students, not real results.",
    bannerOptin: "Anonymous events from users who opted in",
    loading: "Loading…",
    error: "Could not load statistics right now. The database may not be configured.",
    retry: "Try again",
    empty: "No events yet for this dataset.",
    emptySynthetic: "Run the demo seed script to create fictional events.",
    emptyOptin: "Events appear here only when users turn on sharing in the sidebar.",
    shown: "Shown",
    thanks: "Thanks",
    not_now: "Not now",
    why: "Why did I see this?",
    ofShown: "of shown",
    triggers: {
      direct_answer: "Direct answer request",
      break: "Take a break",
      personal_info: "Personal information",
      support: "Support",
    },
  },
  bn: {
    title: "ইনসাইটস",
    intro: "প্রতিটি নাজ কতবার এসেছে আর কোন বোতাম চাপা হয়েছে। শুধু সংখ্যা।",
    dataset: "ডেটাসেট",
    synthetic: "ডেমো ডেটা",
    optin: "সম্মতিপ্রাপ্ত ডেটা",
    bannerSynthetic:
      "ডেমো ডেটা: এই ড্যাশবোর্ড দেখানোর জন্য কাল্পনিক ইভেন্ট। আসল শিক্ষার্থী নয়, আসল ফলাফল নয়।",
    bannerOptin: "যাঁরা শেয়ার করতে সম্মতি দিয়েছেন তাঁদের নামহীন ইভেন্ট",
    loading: "লোড হচ্ছে…",
    error: "এখন পরিসংখ্যান লোড করা গেল না। ডেটাবেস হয়তো সেট করা নেই।",
    retry: "আবার চেষ্টা করো",
    empty: "এই ডেটাসেটে এখনও কোনো ইভেন্ট নেই।",
    emptySynthetic: "কাল্পনিক ইভেন্ট তৈরি করতে ডেমো সিড স্ক্রিপ্ট চালাও।",
    emptyOptin: "ব্যবহারকারীরা সাইডবারে শেয়ার চালু করলেই এখানে ইভেন্ট দেখা যাবে।",
    shown: "দেখানো হয়েছে",
    thanks: "ধন্যবাদ",
    not_now: "এখন না",
    why: "এটা কেন দেখলাম?",
    ofShown: "দেখানোর মধ্যে",
    triggers: {
      direct_answer: "সরাসরি উত্তর চাওয়া",
      break: "বিরতি নাও",
      personal_info: "ব্যক্তিগত তথ্য",
      support: "সাহায্য",
    },
  },
};

async function fetchRows(dataset) {
  const res = await fetch(`/api/insights?dataset=${dataset}`, { cache: "no-store" });
  if (!res.ok) throw new Error("bad status");
  const data = await res.json();
  if (!Array.isArray(data?.rows)) throw new Error("bad body");
  return data.rows;
}

export default function InsightsPage() {
  const { lang } = useAppState();
  const t = TEXT[lang] ?? TEXT.en;
  const [dataset, setDataset] = useState("synthetic");
  const [result, setResult] = useState({ status: "loading", summary: null });

  const load = useCallback((ds) => {
    let cancelled = false;
    fetchRows(ds)
      .then((rows) => !cancelled && setResult({ status: "ok", summary: buildSummary(rows) }))
      .catch(() => !cancelled && setResult({ status: "error", summary: null }));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => load(dataset), [dataset, load]);

  function chooseDataset(ds) {
    if (ds === dataset) return;
    setResult({ status: "loading", summary: null });
    setDataset(ds);
  }

  function retry() {
    setResult({ status: "loading", summary: null });
    load(dataset);
  }

  const synthetic = dataset === "synthetic";

  return (
    <PageContainer title={t.title} intro={t.intro}>

      <div
        role="group"
        aria-label={t.dataset}
        className="mt-4 inline-flex gap-1 rounded-control bg-subtle p-0.5 text-item"
      >
        {["synthetic", "optin"].map((ds) => (
          <button
            key={ds}
            type="button"
            onClick={() => chooseDataset(ds)}
            aria-pressed={dataset === ds}
            className={`inline-flex h-7 items-center rounded-[6px] px-3 text-caption font-medium ${
              dataset === ds
                ? "bg-surface text-fg shadow-sm"
                : "text-muted hover:bg-hover hover:text-fg"
            }`}
          >
            {t[ds]}
          </button>
        ))}
      </div>

      <p
        className={`mt-4 rounded-card border px-4 py-3 text-item font-medium ${
          synthetic
            ? "border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100"
            : "border-line border-l-[3px] border-l-accent bg-accent-soft text-fg"
        }`}
      >
        {synthetic ? t.bannerSynthetic : t.bannerOptin}
      </p>

      <section aria-live="polite" aria-busy={result.status === "loading"} className="mt-6">
        {result.status === "loading" && (
          <p className="text-item text-muted">{t.loading}</p>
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

        {result.status === "ok" && isEmptySummary(result.summary) && (
          <div className="rounded-card border border-dashed border-line p-6 text-center text-item">
            <p className="font-medium">{t.empty}</p>
            <p className="mt-1 text-muted">
              {synthetic ? t.emptySynthetic : t.emptyOptin}
            </p>
          </div>
        )}

        {result.status === "ok" && !isEmptySummary(result.summary) && (
          <ul className="grid gap-4 sm:grid-cols-2">
            {TRIGGER_IDS.map((id) => (
              <TriggerCard key={id} name={t.triggers[id] ?? id} s={result.summary[id]} t={t} />
            ))}
          </ul>
        )}
      </section>
    </PageContainer>
  );
}

function TriggerCard({ name, s, t }) {
  return (
    <li className={`p-4 ${card}`}>
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-body font-semibold">{name}</h2>
        <span className="text-item text-muted">
          {t.shown}: <span className="font-semibold tabular-nums text-fg">{s.shown}</span>
        </span>
      </div>
      <dl className="mt-3 flex flex-col gap-2.5">
        {["thanks", "not_now", "why"].map((action) => (
          <div key={action}>
            <div className="flex justify-between gap-2 text-item">
              <dt>{t[action]}</dt>
              <dd className="tabular-nums">
                {s[action]}{" "}
                <span className="text-muted">
                  ({s.rates[action]}% {t.ofShown})
                </span>
              </dd>
            </div>
            <div
              aria-hidden="true"
              className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-subtle"
            >
              <div
                className="h-full rounded-full bg-accent"
                style={{ width: `${Math.min(100, s.rates[action])}%` }}
              />
            </div>
          </div>
        ))}
      </dl>
    </li>
  );
}
