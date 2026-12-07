// data/guidelines.js
// The twelve design guidelines (G1 to G12) in plain language, BN + EN, for the
// persona demos ("Guidelines in this demo" panel and the "G9 · Survey n=430"
// chips). Titles follow the feature column of docs/RULES.md.
// Figures: ONLY the survey figures already approved in data/nudgeTexts.js
// (checked by lib/personaDemos.test.mjs). A guideline without an approved
// figure with a known meaning has figure: null. Bangla versions are DRAFTS.

export const SURVEY_TAG = { en: "Survey n=430", bn: "জরিপ n=430" };

export const guidelines = {
  G1: {
    en: "An optional, skippable check-in with no score",
    bn: "ঐচ্ছিক, বাদ দেওয়া যায় এমন চেক-ইন, কোনো স্কোর নেই",
    figure: { value: "59.9%", en: "wanted a check-in", bn: "একটি চেক-ইন চেয়েছেন" },
  },
  G2: {
    en: "A gentle note after repeated direct-answer requests",
    bn: "বারবার সরাসরি উত্তর চাইলে একটি আলতো নোট",
    figure: { value: "59.0%", en: "wanted a warning like this", bn: "এমন সতর্কবার্তা চেয়েছেন" },
  },
  G3: {
    en: "Reminders when a message or photo may contain personal information",
    bn: "বার্তা বা ছবিতে ব্যক্তিগত তথ্য থাকতে পারলে রিমাইন্ডার",
    figure: { value: "55.0%", en: "wanted privacy reminders", bn: "গোপনীয়তার রিমাইন্ডার চেয়েছেন" },
  },
  G4: {
    en: "Ways to reach real people and verified helplines",
    bn: "সত্যিকারের মানুষ ও যাচাই করা হেল্পলাইনে পৌঁছানোর উপায়",
    figure: { value: "49.4%", en: "wanted a counsellor referral", bn: "কাউন্সেলরের কাছে রেফারেল চেয়েছেন" },
  },
  G5: {
    en: "Support only after the user's own signal, and \"not now\" is respected",
    bn: "সাহায্যের পরামর্শ শুধু ব্যবহারকারীর নিজের ইঙ্গিতের পরে, আর \"এখন না\" মানা হয়",
    figure: null,
  },
  G6: {
    en: "Clear that it is an AI, not a human, counsellor or doctor",
    bn: "স্পষ্ট যে এটি এআই, কোনো মানুষ, কাউন্সেলর বা ডাক্তার নয়",
    figure: null,
  },
  G7: {
    en: "No encouragement to rely on the chatbot",
    bn: "চ্যাটবটের ওপর নির্ভর করতে কোনো উৎসাহ নয়",
    figure: null,
  },
  G8: {
    en: "Learning support: hints first, the full answer on request",
    bn: "শেখার সহায়তা: আগে ইঙ্গিত, চাইলে পুরো উত্তর",
    figure: { value: "39.2%", en: "did not want direct answers without learning support", bn: "শেখার সহায়তা ছাড়া সরাসরি উত্তর চাননি" },
  },
  G9: {
    en: "Break reminders late at night or after long sessions",
    bn: "গভীর রাতে বা লম্বা সেশনের পরে বিরতির রিমাইন্ডার",
    figure: { value: "43.6%", en: "wanted break reminders", bn: "বিরতির রিমাইন্ডার চেয়েছেন" },
  },
  G10: {
    en: "Replies in the language of the message, Bangla or English",
    bn: "বার্তার ভাষায় উত্তর, বাংলা বা ইংরেজি",
    figure: null,
  },
  G11: {
    en: "No suggestions of medicines or supplements",
    bn: "কোনো ওষুধ বা সাপ্লিমেন্টের পরামর্শ নয়",
    figure: null,
  },
  G12: {
    en: "No diagnosis and no labels",
    bn: "কোনো রোগ নির্ণয় নয়, কোনো তকমা নয়",
    figure: null,
  },
};

export const GUIDELINE_IDS = Object.keys(guidelines);
