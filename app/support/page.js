"use client";

// app/support/page.js
// Helplines from data/helplines.js only, shown through lib/helplines.js
// (helplineView). Entries without details show the placeholder; values are
// never invented. Wording: "Checked against the organisation's own page on
// <date>", never a claim of official approval.
// TODO: re-verify Moner Jotno (source: UNB news report, Nov 2024) before final submission.

import { useAppState } from "../../components/appStore.js";
import PageContainer, { card } from "../../components/PageContainer.js";
import { emergency, helplines } from "../../data/helplines.js";
import { helplineView } from "../../lib/helplines.js";

const TEXT = {
  en: {
    title: "Support",
    calm: "No pressure. You can close this page any time.",
    trust:
      "Talking with someone you trust, such as a friend, family member or teacher, can also help.",
    notClinical: "MindBridge Companion is not a clinical tool and not a medical or counselling service.",
    emergencyTitle: "In an emergency",
    emergencyText: "If you or someone else is in immediate danger, call",
    listTitle: "People you can talk to",
    hours: "Hours",
    checked: (date) => `Checked against the organisation's own page on ${date}.`,
    notChecked: "Not yet checked against the organisation's own page.",
    source: (src) => `Source: ${src}.`,
    call: "Call",
  },
  bn: {
    title: "সাহায্য",
    calm: "কোনো চাপ নেই। যেকোনো সময় এই পাতা বন্ধ করতে পারো।",
    trust: "বিশ্বাস করো এমন কারও সঙ্গে, যেমন বন্ধু, পরিবারের কেউ বা শিক্ষকের সঙ্গে কথা বলাও সাহায্য করতে পারে।",
    notClinical: "মাইন্ডব্রিজ কম্প্যানিয়ন কোনো ক্লিনিক্যাল টুল নয়, চিকিৎসা বা কাউন্সেলিং সেবাও নয়।",
    emergencyTitle: "জরুরি অবস্থায়",
    emergencyText: "তুমি বা অন্য কেউ এখনই বিপদে থাকলে কল করো",
    listTitle: "যাঁদের সঙ্গে কথা বলতে পারো",
    hours: "সময়",
    checked: (date) => `${date} তারিখে প্রতিষ্ঠানের নিজস্ব পাতার সঙ্গে মিলিয়ে দেখা হয়েছে।`,
    notChecked: "এখনও প্রতিষ্ঠানের নিজস্ব পাতার সঙ্গে মিলিয়ে দেখা হয়নি।",
    source: (src) => `সূত্র: ${src}।`,
    call: "কল করো",
  },
};

export default function SupportPage() {
  const { lang } = useAppState();
  const t = TEXT[lang] ?? TEXT.en;

  return (
    <PageContainer title={t.title}>
      <p className="mt-1.5 max-w-[680px] text-item text-muted">
        {t.calm} {t.trust}
      </p>

      <section
        aria-labelledby="emergency-heading"
        className="mt-6 rounded-card border border-rose-200 bg-rose-50 p-4 text-rose-950 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-50"
      >
        <h2 id="emergency-heading" className="font-semibold">{t.emergencyTitle}</h2>
        <p className="mt-1">
          {t.emergencyText}{" "}
          <a href={`tel:${emergency.number}`} className="font-semibold underline underline-offset-2">
            {emergency.number}
          </a>{" "}
          ({emergency.name[lang] ?? emergency.name.en}).
        </p>
      </section>

      <section aria-labelledby="list-heading" className="mt-6">
        <h2 id="list-heading" className="section-label">{t.listTitle}</h2>
        <ul className="mt-3 flex flex-col gap-3">
          {helplines.map((entry) => {
            const view = helplineView(entry, lang);
            return (
              <li key={entry.id} className={`p-4 text-item ${card}`}>
                <h3 className="text-body font-semibold">{view.name}</h3>
                {view.placeholder ? (
                  <p className="mt-1 text-item italic text-muted">{view.placeholder}</p>
                ) : (
                  <>
                    <p className="mt-1">
                      <a
                        href={`tel:${view.tel}`}
                        aria-label={`${t.call} ${view.name}: ${view.number}`}
                        className="font-medium text-accent underline underline-offset-2"
                      >
                        {view.number}
                      </a>
                    </p>
                    {view.hours && (
                      <p className="text-item text-fg">
                        {t.hours}: {view.hours}
                      </p>
                    )}
                    {view.note && <p className="text-item text-fg">{view.note}</p>}
                    <p className="mt-1 text-caption text-muted">
                      {view.checkedOn ? t.checked(view.checkedOn) : t.notChecked}
                      {view.source && !view.checkedOn ? ` ${t.source(view.source)}` : ""}
                    </p>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <p className="mt-6 text-item text-muted">{t.notClinical}</p>
    </PageContainer>
  );
}
