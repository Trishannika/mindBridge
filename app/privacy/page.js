"use client";

// app/privacy/page.js
// Plain-language privacy page (BN + EN), the statistics switch, and
// "Delete everything": deletes this browser's shared statistics on the server
// (lib/telemetry.js deleteMyEvents) and clears this app's local data.

import { useState } from "react";
import StatsSwitch from "../../components/StatsSwitch.js";
import PageContainer, { card } from "../../components/PageContainer.js";
import { actions, useAppState } from "../../components/appStore.js";
import { deleteMyEvents, TELEMETRY_KEYS } from "../../lib/telemetry.js";

const TEXT = {
  en: {
    title: "Privacy",
    intro: "MindBridge Companion is a research prototype for a university thesis. It is not a medical or counselling service, it does not diagnose anyone, and it gives no treatment advice. Here is, in plain words, what happens with your data.",
    sections: [
      {
        title: "What stays in your browser",
        items: [
          "Your chats are saved only in this browser (localStorage).",
          "The counters the rules use (low-mood message count, which nudges were shown and when) are also saved only here.",
          "Your choices on nudge cards and the statistics switch setting stay here too.",
        ],
      },
      {
        title: "What the database stores (only if the switch is on)",
        items: [
          "Nothing, unless you turn on \"Share anonymous nudge statistics\". It is off by default.",
          "If it is on, each nudge event stores four things: a random anonymous id, which nudge (trigger), which button (action), and the time.",
          "These events are deleted automatically after 90 days.",
        ],
      },
      {
        title: "What is sent to Gemini",
        items: [
          "For a study answer, at most your last 10 messages, with phone numbers, emails and long numbers masked first.",
          "Messages with serious phrases are never sent.",
          "Gemini's free tier may be reviewed by people at Google. Please do not type personal information.",
        ],
      },
      {
        title: "What is never stored",
        items: ["Chat text, names, IP addresses and browser details are never stored on our server or database."],
      },
    ],
    statsTitle: "Statistics switch",
    deleteTitle: "Delete everything",
    deleteText:
      "Deletes your shared statistics from the database and clears this app's data in this browser: chats, counters, settings and the anonymous id. Language and theme stay.",
    deleteButton: "Delete everything",
    confirm: "Are you sure? This cannot be undone.",
    yes: "Yes, delete everything",
    cancel: "Cancel",
    busy: "Deleting…",
    done: (n) =>
      `Done. Your data in this browser was deleted, and ${n} shared event${n === 1 ? " was" : "s were"} deleted from the database.`,
    partial:
      "Your data in this browser was deleted. The database could not be reached to delete shared statistics (if any). Please try again later; your anonymous id was kept for that.",
  },
  bn: {
    title: "গোপনীয়তা",
    intro: "মাইন্ডব্রিজ কম্প্যানিয়ন একটি বিশ্ববিদ্যালয় থিসিসের গবেষণা প্রোটোটাইপ। এটি কোনো চিকিৎসা বা কাউন্সেলিং সেবা নয়, কারও রোগনির্ণয় করে না এবং কোনো চিকিৎসার পরামর্শ দেয় না। তোমার তথ্যের কী হয়, সহজ ভাষায় নিচে দেওয়া হলো।",
    sections: [
      {
        title: "যা তোমার ব্রাউজারেই থাকে",
        items: [
          "তোমার চ্যাট শুধু এই ব্রাউজারে (localStorage) সংরক্ষিত থাকে।",
          "নিয়মগুলো যে গণনা ব্যবহার করে (মন খারাপের বার্তার সংখ্যা, কোন নাজ কখন দেখানো হয়েছে) সেগুলোও শুধু এখানেই থাকে।",
          "নাজ কার্ডে তোমার বেছে নেওয়া বোতাম আর পরিসংখ্যান সুইচের সেটিংও এখানেই থাকে।",
        ],
      },
      {
        title: "ডেটাবেসে যা থাকে (শুধু সুইচ চালু থাকলে)",
        items: [
          "\"নামহীন নাজ পরিসংখ্যান শেয়ার করো\" চালু না করলে কিছুই না। শুরুতে এটি বন্ধ থাকে।",
          "চালু থাকলে প্রতিটি নাজ ইভেন্টে চারটি জিনিস থাকে: একটি এলোমেলো নামহীন আইডি, কোন নাজ (ট্রিগার), কোন বোতাম (অ্যাকশন), আর সময়।",
          "এই ইভেন্টগুলো ৯০ দিন পর নিজে থেকেই মুছে যায়।",
        ],
      },
      {
        title: "Gemini-তে যা পাঠানো হয়",
        items: [
          "পড়াশোনার উত্তরের জন্য সর্বোচ্চ তোমার শেষ ১০টি বার্তা, যেখানে ফোন নম্বর, ইমেইল ও লম্বা নম্বর আগেই লুকানো হয়।",
          "গুরুতর শব্দযুক্ত বার্তা কখনো পাঠানো হয় না।",
          "Gemini-র ফ্রি সংস্করণের কথোপকথন Google-এর লোকেরা পর্যালোচনা করতে পারে। তাই ব্যক্তিগত তথ্য লিখো না।",
        ],
      },
      {
        title: "যা কখনো সংরক্ষণ করা হয় না",
        items: ["চ্যাটের লেখা, নাম, আইপি ঠিকানা ও ব্রাউজারের তথ্য আমাদের সার্ভার বা ডেটাবেসে কখনো সংরক্ষণ করা হয় না।"],
      },
    ],
    statsTitle: "পরিসংখ্যান সুইচ",
    deleteTitle: "সব মুছে ফেলো",
    deleteText:
      "ডেটাবেস থেকে তোমার শেয়ার করা পরিসংখ্যান মুছে দেয় এবং এই ব্রাউজারে এই অ্যাপের তথ্য মুছে দেয়: চ্যাট, গণনা, সেটিং ও নামহীন আইডি। ভাষা ও থিম থেকে যায়।",
    deleteButton: "সব মুছে ফেলো",
    confirm: "তুমি কি নিশ্চিত? এটি আর ফেরানো যাবে না।",
    yes: "হ্যাঁ, সব মুছে ফেলো",
    cancel: "বাতিল",
    busy: "মুছে ফেলা হচ্ছে…",
    done: (n) => `সম্পন্ন। এই ব্রাউজারের তথ্য মুছে ফেলা হয়েছে, আর ডেটাবেস থেকে ${n}টি শেয়ার করা ইভেন্ট মুছে ফেলা হয়েছে।`,
    partial:
      "এই ব্রাউজারের তথ্য মুছে ফেলা হয়েছে। শেয়ার করা পরিসংখ্যান (যদি থাকে) মুছতে ডেটাবেসে পৌঁছানো যায়নি। পরে আবার চেষ্টা করো; সেজন্য নামহীন আইডিটি রাখা হয়েছে।",
  },
};

export default function PrivacyPage() {
  const { lang } = useAppState();
  const t = TEXT[lang] ?? TEXT.en;
  const [stage, setStage] = useState("idle"); // idle | confirm | busy | done | partial
  const [deletedCount, setDeletedCount] = useState(0);

  async function deleteEverything() {
    setStage("busy");
    const n = await deleteMyEvents(); // uses the current anonymous id
    if (n === null) {
      // Keep the id so the shared events can still be deleted later.
      actions.forgetEverything([TELEMETRY_KEYS.sessionId]);
      setStage("partial");
    } else {
      actions.forgetEverything();
      setDeletedCount(n);
      setStage("done");
    }
  }

  return (
    <PageContainer title={t.title} intro={t.intro}>

      {t.sections.map((section) => (
        <section key={section.title} className="mt-6">
          <h2 className="section-label">{section.title}</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-item text-fg marker:text-muted">
            {section.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ))}

      <section aria-labelledby="stats-heading" className={`mt-8 p-4 ${card}`}>
        <h2 id="stats-heading" className="mb-2 text-body font-semibold">{t.statsTitle}</h2>
        <StatsSwitch idPrefix="privacy" />
      </section>

      <section aria-labelledby="delete-heading" className={`mt-4 p-4 ${card}`}>
        <h2 id="delete-heading" className="text-body font-semibold">{t.deleteTitle}</h2>
        <p className="mt-1 text-item text-fg">{t.deleteText}</p>

        {(stage === "idle" || stage === "done" || stage === "partial") && (
          <button
            type="button"
            onClick={() => setStage("confirm")}
            className="mt-3 inline-flex h-8 items-center rounded-control border border-rose-300 px-3 text-item font-medium text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300 dark:hover:bg-rose-950/40"
          >
            {t.deleteButton}
          </button>
        )}

        {stage === "confirm" && (
          <div role="alertdialog" aria-labelledby="confirm-text" className="mt-3 rounded-card bg-rose-50 p-3 dark:bg-rose-950/40">
            <p id="confirm-text" className="text-item font-medium text-rose-950 dark:text-rose-50">{t.confirm}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={deleteEverything}
                className="inline-flex h-8 items-center rounded-control bg-rose-700 px-3 text-item font-medium text-white hover:bg-rose-800"
              >
                {t.yes}
              </button>
              <button
                type="button"
                onClick={() => setStage("idle")}
                className="inline-flex h-8 items-center rounded-control border border-line bg-surface px-3 text-label font-medium hover:bg-subtle"
              >
                {t.cancel}
              </button>
            </div>
          </div>
        )}

        <p role="status" className="mt-3 text-item text-fg">
          {stage === "busy" ? t.busy : stage === "done" ? t.done(deletedCount) : stage === "partial" ? t.partial : ""}
        </p>
      </section>
    </PageContainer>
  );
}
