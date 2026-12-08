"use client";

// app/privacy/page.js
// Plain-language privacy page (BN + EN) and "Delete everything", which clears
// this app's data in this browser. No nudge or chat data is stored on the
// server: the database holds only account emails and password hashes.

import { useState } from "react";
import PageContainer, { card } from "../../components/PageContainer.js";
import { actions, useAppState } from "../../components/appStore.js";

const TEXT = {
  en: {
    title: "Privacy",
    intro: "MindVero Companion is a research prototype for a university thesis. It is not a medical or counselling service, it does not diagnose anyone, and it gives no treatment advice. Here is, in plain words, what happens with your data.",
    sections: [
      {
        title: "What stays in your browser",
        items: [
          "Your chats are saved only in this browser (localStorage).",
          "The counters the rules use (low-mood message count, which nudges were shown and when) are also saved only here.",
          "Your choices on nudge cards and your settings stay here too.",
        ],
      },
      {
        title: "Your account",
        items: [
          "If you create an account, the database stores only your email and a password hash (bcrypt). Never the password itself, no name, no phone number.",
          "Your chats are not linked to your account and are never stored on our server.",
          "Demo personas need no account: nothing about you is stored for them.",
        ],
      },
      {
        title: "No nudge or chat data is collected",
        items: [
          "The server stores only your email and a password hash, and only if you create an account. Nothing else.",
          "Which nudges you see and which buttons you press are not sent anywhere. They stay in this browser.",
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
        items: ["Chat text, names, IP addresses and browser details are never stored on our server or database. Logging out does not delete chats from this browser; use \"Clear chats on this device\" in Settings."],
      },
    ],
    deleteTitle: "Delete everything",
    deleteText:
      "Clears this app's data in this browser: chats, counters and settings. Language and theme stay. Your account is not deleted; to delete it, use Settings > Account > Delete my account.",
    deleteButton: "Delete everything",
    confirm: "Are you sure? This cannot be undone.",
    yes: "Yes, delete everything",
    cancel: "Cancel",
    done: "Done. Your data in this browser was deleted.",
  },
  bn: {
    title: "গোপনীয়তা",
    intro: "মাইন্ড ভেরো কম্প্যানিয়ন একটি বিশ্ববিদ্যালয় থিসিসের গবেষণা প্রোটোটাইপ। এটি কোনো চিকিৎসা বা কাউন্সেলিং সেবা নয়, কারও রোগনির্ণয় করে না এবং কোনো চিকিৎসার পরামর্শ দেয় না। তোমার তথ্যের কী হয়, সহজ ভাষায় নিচে দেওয়া হলো।",
    sections: [
      {
        title: "যা তোমার ব্রাউজারেই থাকে",
        items: [
          "তোমার চ্যাট শুধু এই ব্রাউজারে (localStorage) সংরক্ষিত থাকে।",
          "নিয়মগুলো যে গণনা ব্যবহার করে (মন খারাপের বার্তার সংখ্যা, কোন নাজ কখন দেখানো হয়েছে) সেগুলোও শুধু এখানেই থাকে।",
          "নাজ কার্ডে তোমার বেছে নেওয়া বোতাম আর তোমার সেটিংও এখানেই থাকে।",
        ],
      },
      {
        title: "তোমার অ্যাকাউন্ট",
        items: [
          "অ্যাকাউন্ট খুললে ডেটাবেসে শুধু তোমার ইমেইল আর পাসওয়ার্ডের হ্যাশ (bcrypt) থাকে। পাসওয়ার্ড নিজে কখনো নয়, কোনো নাম বা ফোন নম্বর নয়।",
          "তোমার চ্যাট অ্যাকাউন্টের সাথে যুক্ত নয় এবং আমাদের সার্ভারে কখনো রাখা হয় না।",
          "ডেমো পারসোনার জন্য কোনো অ্যাকাউন্ট লাগে না: তোমার কোনো তথ্য রাখা হয় না।",
        ],
      },
      {
        title: "নাজ বা চ্যাটের কোনো তথ্য সংগ্রহ করা হয় না",
        items: [
          "সার্ভারে শুধু তোমার ইমেইল আর পাসওয়ার্ডের হ্যাশ থাকে, তাও কেবল অ্যাকাউন্ট খুললে। এর বাইরে কিছু নয়।",
          "তুমি কোন নাজ দেখছ আর কোন বোতাম চাপছ, তা কোথাও পাঠানো হয় না। সেগুলো এই ব্রাউজারেই থাকে।",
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
        items: ["চ্যাটের লেখা, নাম, আইপি ঠিকানা ও ব্রাউজারের তথ্য আমাদের সার্ভার বা ডেটাবেসে কখনো সংরক্ষণ করা হয় না। লগ আউট করলে এই ব্রাউজার থেকে চ্যাট মুছে যায় না; সেটিংসে \"এই ডিভাইসের চ্যাট মুছে ফেলো\" ব্যবহার করো।"],
      },
    ],
    deleteTitle: "সব মুছে ফেলো",
    deleteText:
      "এই ব্রাউজারে এই অ্যাপের তথ্য মুছে দেয়: চ্যাট, গণনা ও সেটিং। ভাষা ও থিম থেকে যায়। তোমার অ্যাকাউন্ট মোছে না; সেটি মুছতে সেটিংস > অ্যাকাউন্ট > আমার অ্যাকাউন্ট মুছে ফেলো ব্যবহার করো।",
    deleteButton: "সব মুছে ফেলো",
    confirm: "তুমি কি নিশ্চিত? এটি আর ফেরানো যাবে না।",
    yes: "হ্যাঁ, সব মুছে ফেলো",
    cancel: "বাতিল",
    done: "সম্পন্ন। এই ব্রাউজারের তথ্য মুছে ফেলা হয়েছে।",
  },
};

export default function PrivacyPage() {
  const { lang } = useAppState();
  const t = TEXT[lang] ?? TEXT.en;
  const [stage, setStage] = useState("idle"); // idle | confirm | done

  /** Local only: nothing about nudges or chats is on the server to delete. */
  function deleteEverything() {
    actions.forgetEverything();
    setStage("done");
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

      <section aria-labelledby="delete-heading" className={`mt-8 p-4 ${card}`}>
        <h2 id="delete-heading" className="text-body font-semibold">{t.deleteTitle}</h2>
        <p className="mt-1 text-item text-fg">{t.deleteText}</p>

        {(stage === "idle" || stage === "done") && (
          <button
            type="button"
            onClick={() => setStage("confirm")}
            className="mt-3 inline-flex h-8 items-center rounded-control border border-danger-line px-3 text-item font-medium text-danger hover:bg-danger-soft"
          >
            {t.deleteButton}
          </button>
        )}

        {stage === "confirm" && (
          <div role="alertdialog" aria-labelledby="confirm-text" className="mt-3 rounded-card bg-danger-soft p-3">
            <p id="confirm-text" className="text-item font-medium text-fg">{t.confirm}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={deleteEverything}
                className="inline-flex h-8 items-center rounded-control bg-danger-fill px-3 text-item font-medium text-primary-fg hover:bg-danger-fill-hover"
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
          {stage === "done" ? t.done : ""}
        </p>
      </section>
    </PageContainer>
  );
}
