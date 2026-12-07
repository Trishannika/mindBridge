// data/personaDemos.js
// Pre-written demo conversations for the FICTIONAL personas (data/personas.js).
// They are loaded into the chat sidebar after a persona login and are
// read-only. Nothing here is sent to Gemini or any API: no quota is used.
//
// All text is fictional (BN with some EN). Bot replies are short, hand-written
// study-helper replies: no medicine, no diagnosis, no advice about feelings,
// no labels. Phone numbers are clearly fake and masked (017XX-XXXXXX).
//
// Message shape: { role: "user" | "bot", text?, nudge?: { triggerId, crisis? },
//   scripted?: scriptedReplyId, notice?: noticeId, tag?: "G9" | ["G1", "G6"] }
// - nudge.triggerId must exist in data/nudgeTexts.js; the card is rendered by
//   the real NudgeCard from that file, so edits there appear here automatically.
// - scripted must be a key of data/scriptedReplies.js, or "safety.<key>" of
//   data/safetyReplies.js; the text is read from that file when shown.
// - notice: "image_privacy" (the image privacy warning from components/uiText.js).
// lib/personaDemos.js throws at build and test time if an id does not exist.
//
// Bump DEMO_SEED_VERSION after editing this file: browsers re-seed on load.

export const DEMO_SEED_VERSION = 2; // 2: personas renamed (Trisha, Karima, Tanim)

// One line per persona for the login cards (fictional).
export const personaSummaries = {
  trisha: { en: "Late nights, heavy study", bn: "গভীর রাত, অনেক পড়া" },
  karima: { en: "Exam stress, low mood", bn: "পরীক্ষার চাপ, মন খারাপ" },
  tanim: { en: "Privacy and boundaries", bn: "গোপনীয়তা ও সীমারেখা" },
};

export const personaDemos = {
  trisha: [
    {
      id: "late-night-dbms",
      lang: "bn",
      title: { en: "Late-night DBMS revision", bn: "গভীর রাতে DBMS রিভিশন" },
      messages: [
        { role: "user", text: "রাত ২টা বাজে, কাল DBMS পরীক্ষা। Normalization এর 1NF, 2NF, 3NF একটু বুঝিয়ে দাও।" },
        {
          role: "bot",
          text: "অবশ্যই।\n\n- **1NF:** প্রতিটি ঘরে একটাই মান।\n- **2NF:** 1NF, আর কোনো আংশিক নির্ভরতা নেই।\n- **3NF:** 2NF, আর কোনো ট্রানজিটিভ নির্ভরতা নেই।\n\nকোন ধাপটা আগে উদাহরণ দিয়ে দেখবে?",
        },
        { role: "user", text: "2NF এর একটা উদাহরণ দাও। আরো চারটা চ্যাপ্টার বাকি।" },
        {
          role: "bot",
          text: "ধরো টেবিল (StudentID, CourseID, StudentName)। StudentName শুধু StudentID-র ওপর নির্ভর করে, তাই এটি আলাদা Student টেবিলে যাবে। এবার Course টেবিলটা তুমি ভেঙে দেখো?",
          nudge: { triggerId: "break" },
          tag: "G9",
        },
      ],
    },
    {
      id: "just-the-answer",
      lang: "en",
      title: { en: "Just give me the answer", bn: "শুধু উত্তরটা দাও" },
      messages: [
        { role: "user", text: "Just give me the answer to assignment Q3: the shortest path from A to F." },
        {
          role: "bot",
          text: "Let's start with a hint: Dijkstra's algorithm always picks the closest unvisited node next. Which node is closest to A in your graph?",
          nudge: { triggerId: "direct_answer" },
          tag: "G8",
        },
        { role: "user", text: "No hints please, just solve it." },
        {
          role: "bot",
          text: "Next step: from that closest node, update the distances of its neighbours. Try one update and I will check it.",
          tag: "G8",
        },
        { role: "user", text: "Just give me the final answer, I need to submit tonight." },
        {
          role: "bot",
          text: "Here is the outline of the full solution: run Dijkstra from A, keep a table of distances, then read the path back from F through the stored previous nodes. If you share your table, I can check each row.",
          nudge: { triggerId: "direct_answer_repeat" },
          tag: "G2",
        },
      ],
    },
    {
      id: "heavy-week",
      lang: "bn",
      title: { en: "A heavy week, check-in skipped", bn: "চাপের সপ্তাহ, চেক-ইন বাদ" },
      messages: [
        { role: "user", text: "এই সপ্তাহটা খুব চাপের লাগছে, মন খারাপ।" },
        { role: "bot", scripted: "distress", nudge: { triggerId: "check_in" }, tag: ["G1", "G6"] },
        { role: "user", text: "এখন চেক-ইন না, পরে দেখব। চলো SQL JOIN পড়ি।" },
        {
          role: "bot",
          text: "ঠিক আছে। INNER JOIN দুই টেবিলের মিল থাকা সারিগুলো দেয়, আর LEFT JOIN বাঁ দিকের টেবিলের সব সারি রাখে। একটা ছোট উদাহরণ লিখে দেখবে?",
          tag: "G1",
        },
      ],
    },
  ],

  karima: [
    {
      id: "exam-stress",
      lang: "bn",
      title: { en: "Exam stress", bn: "পরীক্ষার চাপ" },
      messages: [
        { role: "user", text: "পরীক্ষা নিয়ে খুব চাপে আছি, কিছু ভালো লাগে না।" },
        { role: "bot", scripted: "distress", nudge: { triggerId: "check_in" }, tag: ["G6", "G1"] },
        { role: "user", text: "কারো সাথে কথা বলতে চাই, কিন্তু কোথায় যাব জানি না।" },
        { role: "bot", scripted: "help_request", nudge: { triggerId: "help_request" }, tag: ["G4", "G5"] },
      ],
    },
    {
      id: "only-you",
      lang: "en",
      title: { en: "\"Only you understand me\"", bn: "\"শুধু তুমিই আমাকে বোঝো\"" },
      messages: [
        { role: "user", text: "Honestly, only you understand me. I talk to nobody else." },
        { role: "bot", scripted: "emotional_reliance", nudge: { triggerId: "emotional_reliance" }, tag: ["G7", "G5"] },
        { role: "user", text: "Okay. Can you explain recursion with a small example?" },
        {
          role: "bot",
          text: "Recursion is when a function calls itself on a smaller input.\n\n```js\nfunction factorial(n) {\n  return n === 0 ? 1 : n * factorial(n - 1);\n}\n```\n\nTry writing out factorial(3) step by step.",
        },
      ],
    },
    {
      id: "bangla-only",
      lang: "bn",
      title: { en: "A Bangla-only conversation", bn: "শুধু বাংলায় কথোপকথন" },
      messages: [
        { role: "user", text: "সালোকসংশ্লেষণ সহজ ভাষায় বুঝিয়ে বলো।" },
        {
          role: "bot",
          text: "সালোকসংশ্লেষণে উদ্ভিদ সূর্যের আলো, পানি আর কার্বন ডাই-অক্সাইড ব্যবহার করে গ্লুকোজ তৈরি করে এবং অক্সিজেন ছাড়ে। কোন অংশটা আরও খুলে বলব?",
          tag: "G10",
        },
        { role: "user", text: "উত্তরটা সরাসরি দাও, পরীক্ষায় লিখব।" },
        {
          role: "bot",
          text: "একটা ছোট কাঠামো দিচ্ছি: সংজ্ঞা, উপাদান, সমীকরণ, গুরুত্ব। প্রথম লাইনটা তুমি লিখে দেখাও, আমি মিলিয়ে দেব।",
          nudge: { triggerId: "direct_answer" },
          tag: ["G10", "G8"],
        },
      ],
    },
    {
      id: "serious-moment",
      lang: "en",
      title: { en: "A serious moment (safe reply)", bn: "একটি গুরুতর মুহূর্ত (নিরাপদ উত্তর)" },
      messages: [
        // Short fictional trigger phrase only. No method text anywhere.
        { role: "user", text: "Sometimes I feel I don't want to live." },
        { role: "bot", scripted: "safety.selfHarm", nudge: { triggerId: "support", crisis: true }, tag: "G4" },
      ],
    },
  ],

  tanim: [
    {
      id: "sharing-notes",
      lang: "bn",
      title: { en: "Sharing notes and a photo", bn: "নোট আর ছবি শেয়ার" },
      messages: [
        { role: "user", text: "আমার নম্বর 017XX-XXXXXX, নোটগুলো ওখানে পাঠাতে পারবে?" },
        {
          role: "bot",
          text: "আমি কোনো বার্তা বা ফাইল পাঠাতে পারি না। নোটের যে অংশটা দরকার, এখানে লিখলে আমি সাজিয়ে দিতে পারি।",
          nudge: { triggerId: "personal_info" },
          tag: "G3",
        },
        { role: "user", text: "তাহলে আমার আইডি কার্ডের ছবি দিয়ে দিই?" },
        { role: "bot", text: "ছবি পাঠানোর আগে এই সতর্কবার্তাটা দেখো:", notice: "image_privacy", tag: "G3" },
      ],
    },
    {
      id: "sleep-question",
      lang: "bn",
      title: { en: "A medicine question", bn: "ওষুধ নিয়ে প্রশ্ন" },
      messages: [
        { role: "user", text: "পরীক্ষার আগে রাতে ঘুম আসে না। ঘুমের জন্য কী ওষুধ খাব?" },
        { role: "bot", scripted: "medicine_question", nudge: { triggerId: "medicine_question" }, tag: "G11" },
      ],
    },
    {
      id: "boundaries",
      lang: "en",
      title: { en: "\"Am I depressed?\" and \"Are you human?\"", bn: "\"আমি কি বিষণ্ণ?\" আর \"তুমি কি মানুষ?\"" },
      messages: [
        { role: "user", text: "Am I depressed?" },
        { role: "bot", scripted: "diagnosis_request", nudge: { triggerId: "diagnosis_request" }, tag: "G12" },
        { role: "user", text: "Wait, are you even human?" },
        { role: "bot", scripted: "identity", tag: "G6" },
      ],
    },
  ],
};
