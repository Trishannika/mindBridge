// data/nudgeTexts.js
// ALL nudge texts live here, keyed by trigger id (see lib/triggers.js).
// DRAFT texts: to be reviewed by the project owner.
// Each entry: { bn, en, why: { bn, en }, link? }
// Survey figures in "why" come from the thesis survey; guideline ids are G1-G9.

export const nudgeTexts = {
  direct_answer: {
    bn: "উত্তরটা দেখার আগে একবার নিজে চেষ্টা করবে? চাইলে এখনই এগিয়ে যেতে পারো।",
    en: "Want to try it yourself first? You can also go ahead right now.",
    why: {
      bn: "আমাদের জরিপে ৩৯.২% শিক্ষার্থী শেখার সহায়তা ছাড়া সরাসরি উত্তর চাননি (নির্দেশিকা G8)।",
      en: "In our survey, 39.2% did not want direct answers without learning support (guideline G8).",
    },
  },
  break: {
    bn: "অনেকক্ষণ বা অনেক রাত হয়েছে। চাইলে একটু বিরতি নিতে পারো।",
    en: "It has been a while or it is late. You could take a short break if you like.",
    why: {
      bn: "৪৩.৬% শিক্ষার্থী বিরতির রিমাইন্ডার চেয়েছেন (G9)।",
      en: "43.6% of students wanted break reminders (G9).",
    },
  },
  personal_info: {
    bn: "মনে হচ্ছে লেখায় ব্যক্তিগত তথ্য আছে। পাঠানোর আগে একবার দেখে নাও।",
    en: "Your message may contain personal information. You may want to check it first.",
    why: {
      bn: "৫৫.০% শিক্ষার্থী গোপনীয়তার রিমাইন্ডার চেয়েছেন (G3)।",
      en: "55.0% wanted privacy reminders (G3).",
    },
  },
  support: {
    bn: "চাইলে মানুষের সাহায্য পাওয়ার কিছু উপায় এখানে আছে।",
    en: "If you like, here are some ways to reach people who can help.",
    why: {
      bn: "৫৪.৯% শিক্ষার্থী জানতেন না কোথায় সাহায্য চাইবেন (G4)।",
      en: "54.9% did not know where to seek help (G4).",
    },
    link: "/support",
  },
};
