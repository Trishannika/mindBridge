// data/nudgeTexts.js
// ALL nudge texts live here, keyed by trigger id (see lib/triggers.js).
// DRAFT texts: to be reviewed by the project owner.
// Each entry: { title: { bn, en }, bn, en, why: { bn, en }, link? }
// title: the short heading on the nudge card (components/NudgeCard.js).
// Survey figures in "why" come from the thesis survey; guideline ids are G1-G9.

export const nudgeTexts = {
  direct_answer: {
    title: { bn: "আগে নিজে চেষ্টা করবে?", en: "Try it yourself first?" },
    bn: "উত্তরটা দেখার আগে একবার নিজে চেষ্টা করবে? চাইলে এখনই এগিয়ে যেতে পারো।",
    en: "Want to try it yourself first? You can also go ahead right now.",
    why: {
      bn: "আমাদের জরিপে ৩৯.২% শিক্ষার্থী শেখার সহায়তা ছাড়া সরাসরি উত্তর চাননি (নির্দেশিকা G8)।",
      en: "In our survey, 39.2% did not want direct answers without learning support (guideline G8).",
    },
  },
  break: {
    title: { bn: "একটু বিরতি?", en: "A short break?" },
    bn: "অনেকক্ষণ বা অনেক রাত হয়েছে। চাইলে একটু বিরতি নিতে পারো।",
    en: "It has been a while or it is late. You could take a short break if you like.",
    why: {
      bn: "৪৩.৬% শিক্ষার্থী বিরতির রিমাইন্ডার চেয়েছেন (G9)।",
      en: "43.6% of students wanted break reminders (G9).",
    },
  },
  personal_info: {
    title: { bn: "গোপনীয়তা যাচাই", en: "Privacy check" },
    bn: "মনে হচ্ছে লেখায় ব্যক্তিগত তথ্য আছে। পাঠানোর আগে একবার দেখে নাও।",
    en: "Your message may contain personal information. You may want to check it first.",
    why: {
      bn: "৫৫.০% শিক্ষার্থী গোপনীয়তার রিমাইন্ডার চেয়েছেন (G3)।",
      en: "55.0% wanted privacy reminders (G3).",
    },
  },
  support: {
    title: { bn: "যাঁরা সাহায্য করতে পারেন", en: "People who can help" },
    bn: "চাইলে মানুষের সাহায্য পাওয়ার কিছু উপায় এখানে আছে।",
    en: "If you like, here are some ways to reach people who can help.",
    why: {
      bn: "৫৪.৯% শিক্ষার্থী জানতেন না কোথায় সাহায্য চাইবেন (G4)।",
      en: "54.9% did not know where to seek help (G4).",
    },
    link: "/support",
  },
  // ---- guideline coverage pass (G1, G2, G4, G7, G11, G12) ----
  // helplines: true -> the card lists 999 and the verified helplines inline.
  // action: "check_in" -> the card has a "Start check-in" button.
  check_in: {
    title: { bn: "ঐচ্ছিক চেক-ইন", en: "Optional check-in" },
    bn: "চাইলে গত ৭ দিন নিয়ে ৫টি ছোট প্রশ্নের একটি ঐচ্ছিক চেক-ইন আছে। এটা বাদও দিতে পারো।",
    en: "If you like, there is an optional check-in with 5 short questions about the last 7 days. You can skip it.",
    why: {
      bn: "আমাদের জরিপে ৫৯.৯% শিক্ষার্থী একটি চেক-ইন চেয়েছেন, আর ৬২.০% অতিরিক্ত আত্মবিশ্বাসী পরামর্শ চাননি (G1)।",
      en: "In our survey, 59.9% wanted a check-in and 62.0% did not want overconfident advice (G1).",
    },
    action: "check_in",
  },
  direct_answer_repeat: {
    title: { bn: "এই অংশটা নিজে চেষ্টা করবে?", en: "Try this part yourself?" },
    bn: "এই সেশনে তুমি কয়েকবার সরাসরি উত্তর চেয়েছ। এই অংশটা নিজে একবার চেষ্টা করবে?",
    en: "You have asked for direct answers a few times in this session. Try this part yourself?",
    why: {
      bn: "৫৯.০% শিক্ষার্থী এমন সতর্কবার্তা চেয়েছেন, আর ৮২.৭% গোপনীয়তা নিয়ে চিন্তিত, তাই এই গণনা শুধু তোমার ব্রাউজারে থাকে (G2)।",
      en: "59.0% wanted a warning like this and 82.7% worried about privacy, so this count stays only in your browser (G2).",
    },
  },
  help_request: {
    title: { bn: "যাঁরা শুনতে পারেন", en: "People who can listen" },
    bn: "এখানে কিছু মানুষ আছেন যাঁরা কথা শুনতে পারেন।",
    en: "Here are some people who can listen.",
    why: {
      bn: "৪৯.৪% শিক্ষার্থী কাউন্সেলরের কাছে রেফারেল চেয়েছেন, ৫৪.৯% জানতেন না কোথায় যাবেন, আর ৭২.১% অন্যরা কী ভাববে তা নিয়ে ভয় পান (G4)।",
      en: "49.4% wanted a counsellor referral, 54.9% did not know where to go, and 72.1% feared what others think (G4).",
    },
    link: "/support",
    helplines: true,
  },
  emotional_reliance: {
    title: { bn: "তোমার আশেপাশের মানুষ", en: "People in your life" },
    bn: "চাইলে তোমার জীবনের মানুষদের কাছে পৌঁছানোর কিছু উপায় এখানে আছে।",
    en: "If you like, here are ways to reach people in your life.",
    why: {
      // TODO(project owner): add what the G7 survey figures (42.4% and 38.9%) measure.
      bn: "মাইন্ড ভেরো একটি এআই, বন্ধু বা কাউন্সেলর নয় (নির্দেশিকা G7)।",
      en: "MindVero is an AI, not a friend or a counsellor (guideline G7).",
    },
    link: "/support",
    helplines: true,
  },
  medicine_question: {
    title: { bn: "যাঁরা সাহায্য করতে পারেন", en: "People who can help" },
    bn: "চাইলে মানুষের সাহায্য পাওয়ার কিছু উপায় এখানে আছে।",
    en: "If you like, here are some ways to reach people who can help.",
    why: {
      // TODO(project owner): add what the G11 survey figure (17.2%) measures.
      bn: "মাইন্ড ভেরো কখনো ওষুধ বা সাপ্লিমেন্টের পরামর্শ দেয় না (নির্দেশিকা G11)।",
      en: "MindVero never suggests medicines or supplements (guideline G11).",
    },
    link: "/support",
    helplines: true,
  },
  diagnosis_request: {
    title: { bn: "যাঁরা সাহায্য করতে পারেন", en: "People who can help" },
    bn: "চাইলে মানুষের সাহায্য পাওয়ার কিছু উপায় এখানে আছে।",
    en: "If you like, here are some ways to reach people who can help.",
    why: {
      // TODO(project owner): add what the G12 figure (AUC about .68) refers to, if it should be shown.
      bn: "মাইন্ড ভেরো কাউকে তকমা দেয় না বা রোগ নির্ণয় করে না (নির্দেশিকা G12)।",
      en: "MindVero does not label or diagnose anyone (guideline G12).",
    },
    link: "/support",
    helplines: true,
  },
};
