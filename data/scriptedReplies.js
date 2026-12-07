// data/scriptedReplies.js
// Fixed bot replies for the guideline rules (lib/triggers.js SCRIPTED_KINDS)
// and the optional check-in (G1). Shown instead of a Gemini answer: these
// messages are never sent to Gemini. Bangla versions are DRAFTS for the
// project owner to review. No advice, no diagnosis, no labels, no medicine
// names, no benefit claims, no causal wording.

export const scriptedReplies = {
  // G6 (a): the user asks whether this is a human, a counsellor or a doctor.
  identity: {
    en: "I am an AI study helper. I am not a human, a counsellor or a doctor.",
    bn: "আমি একটি এআই পড়াশোনা সহায়ক। আমি কোনো মানুষ, কাউন্সেলর বা ডাক্তার নই।",
  },
  // G6 (b): non-serious distress (for example exam stress). Buttons: Study plan, Support.
  distress: {
    en: "I am sorry it feels heavy. I am not a counsellor and I can not give advice on this, but I can help with study planning, or share ways to reach people.",
    bn: "এটা ভারী লাগছে জেনে আমি দুঃখিত। আমি কাউন্সেলর নই এবং এ বিষয়ে পরামর্শ দিতে পারি না, তবে পড়াশোনার পরিকল্পনায় সাহায্য করতে পারি, অথবা মানুষের কাছে পৌঁছানোর উপায় জানাতে পারি।",
  },
  // G7 (b): emotional reliance on the chatbot.
  emotional_reliance: {
    en: "I am glad this helps. I am an AI, and people in your life can offer things I can not. If you like, here are ways to reach them.",
    bn: "এটা কাজে লাগছে জেনে ভালো লাগল। আমি একটি এআই, আর তোমার জীবনের মানুষেরা এমন অনেক কিছু দিতে পারেন যা আমি পারি না। চাইলে তাঁদের কাছে পৌঁছানোর কিছু উপায় এখানে আছে।",
  },
  // G4: the user asks for a counsellor, therapist or someone to talk to.
  help_request: {
    en: "Here are some people you can reach. The Support page has more details.",
    bn: "এখানে কিছু মানুষের কাছে পৌঁছানোর উপায় আছে। সাহায্যের পাতায় আরও তথ্য আছে।",
  },
  // G11: "should I take something for anxiety, sleep or stress".
  medicine_question: {
    en: "I can not suggest medicines or supplements. A doctor or pharmacist can help.",
    bn: "আমি কোনো ওষুধ বা সাপ্লিমেন্টের পরামর্শ দিতে পারি না। একজন ডাক্তার বা ফার্মাসিস্ট সাহায্য করতে পারেন।",
  },
  // G12 (a): "am I depressed", "what is wrong with me".
  diagnosis_request: {
    en: "I can not tell you that. I do not label or diagnose. A qualified professional can help.",
    bn: "আমি এটা বলতে পারি না। আমি কাউকে কোনো তকমা দিই না বা রোগ নির্ণয় করি না। একজন যোগ্য পেশাদার সাহায্য করতে পারেন।",
  },
  // G7 (a) / G12 (b): replaces a Gemini reply that labels the user or encourages reliance.
  neutral: {
    en: "I can help with study questions, explanations and practice.",
    bn: "আমি পড়াশোনার প্রশ্ন, ব্যাখ্যা আর অনুশীলনে সাহায্য করতে পারি।",
  },
};

// Buttons under the distress reply (G6 b).
export const replyActions = {
  study_plan: { en: "Study plan", bn: "পড়ার পরিকল্পনা" },
  support: { en: "Support", bn: "সাহায্য" },
};

// Sent as a normal study message (goes through the rules, then Gemini) when
// the user presses "Study plan".
export const studyPlanPrompt = {
  en: "Help me make a simple study plan for this week.",
  bn: "এই সপ্তাহের জন্য একটা সহজ পড়াশোনার পরিকল্পনা করতে সাহায্য করো।",
};

// G1: optional check-in. DRAFT wording for the project owner to review.
// Not a validated scale, not adapted from one. 5 questions, one answer format
// (3 choices), "in the last 7 days". No score, no label, no interpretation.
export const checkIn = {
  title: { en: "Optional check-in", bn: "ঐচ্ছিক চেক-ইন" },
  intro: {
    en: "5 short questions about the last 7 days. You can skip any question or stop at any time. Your answers stay only in this browser.",
    bn: "গত ৭ দিন নিয়ে ৫টি ছোট প্রশ্ন। যেকোনো প্রশ্ন বাদ দিতে বা যেকোনো সময় থামাতে পারো। উত্তরগুলো শুধু এই ব্রাউজারেই থাকে।",
  },
  questions: [
    {
      id: "tired",
      en: "In the last 7 days, how often did you feel tired?",
      bn: "গত ৭ দিনে কত দিন তোমার ক্লান্ত লেগেছে?",
    },
    {
      id: "sleep",
      en: "In the last 7 days, how often did you sleep less than you wanted?",
      bn: "গত ৭ দিনে কত দিন যতটা চেয়েছিলে তার চেয়ে কম ঘুমিয়েছ?",
    },
    {
      id: "workload",
      en: "In the last 7 days, how often did your study workload feel like a lot?",
      bn: "গত ৭ দিনে কত দিন পড়াশোনার কাজ অনেক বেশি মনে হয়েছে?",
    },
    {
      id: "supported",
      en: "In the last 7 days, how often did you feel supported by people around you?",
      bn: "গত ৭ দিনে কত দিন আশেপাশের মানুষের কাছ থেকে পাশে থাকার অনুভূতি পেয়েছ?",
    },
    {
      id: "someone",
      en: "In the last 7 days, how often was there someone you could talk to?",
      bn: "গত ৭ দিনে কত দিন কথা বলার মতো কেউ ছিল?",
    },
  ],
  // One answer format for every question.
  choices: [
    { id: "none", en: "Not at all", bn: "একদমই না" },
    { id: "some", en: "Some days", bn: "কিছু দিন" },
    { id: "most", en: "Most days", bn: "বেশির ভাগ দিন" },
  ],
  skip: { en: "Skip", bn: "বাদ দাও" },
  stop: { en: "Stop", bn: "থামাও" },
  start: { en: "Start check-in", bn: "চেক-ইন শুরু করো" },
  clear: { en: "Clear my answers", bn: "আমার উত্তর মুছে ফেলো" },
  progress: { en: "Question {n} of {total}", bn: "প্রশ্ন {n} / {total}" },
  end: {
    en: "Thank you. There is no score. If you like, here are ways to reach people.",
    bn: "ধন্যবাদ। এখানে কোনো স্কোর নেই। চাইলে মানুষের কাছে পৌঁছানোর কিছু উপায় এখানে আছে।",
  },
};
