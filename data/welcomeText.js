// data/welcomeText.js
// Every text on the Welcome / About page (/welcome), BN + EN, in one place so
// the wording is easy to edit. Bangla versions are DRAFTS for the project
// owner to review. No emojis.
//
// Figures: ONLY survey figures already approved in data/nudgeTexts.js (and
// the sample size n=430 given by the project owner); each is shown with
// "Survey n=430". lib/welcomeText.test.mjs fails if any number here is not on
// its allowed list. A guideline without an approved figure with a known
// meaning has figure: null. No diagnosis, labels, benefit or causal claims.

export const SURVEY_TAG = { en: "Survey n=430", bn: "জরিপ n=430" };

export const welcomeText = {
  skip: { en: "Skip", bn: "এড়িয়ে যাও" },
  start: { en: "Start chatting", bn: "চ্যাট শুরু করো" },
  howLink: { en: "See how it works", bn: "কীভাবে কাজ করে দেখো" },

  hero: {
    title: "MindVero Companion",
    purpose: {
      en: "Ask anything for study, work or everyday life. Gentle, rule-based nudges for healthier AI use.",
      bn: "পড়াশোনা, কাজ বা দৈনন্দিন জীবনের যেকোনো কিছু জিজ্ঞেস করো। আরও সুস্থভাবে এআই ব্যবহারের জন্য নিয়মভিত্তিক আলতো নাজ।",
    },
    note: {
      en: "Research prototype. Not a medical or counselling service.",
      bn: "গবেষণার প্রোটোটাইপ। কোনো চিকিৎসা বা কাউন্সেলিং সেবা নয়।",
    },
  },

  why: {
    title: { en: "Why we built this", bn: "কেন আমরা এটি বানিয়েছি" },
    paragraphs: [
      {
        en: "Many undergraduate students in Bangladesh use AI chatbots for study, and some also turn to them when they feel stressed. Our thesis looks at how reliance on these chatbots and students' mental health appear together. It makes no claim about cause.",
        bn: "বাংলাদেশের অনেক স্নাতক শিক্ষার্থী পড়াশোনার জন্য এআই চ্যাটবট ব্যবহার করেন, আর কেউ কেউ চাপ অনুভব করলেও এগুলোর কাছে যান। আমাদের থিসিস দেখে এই চ্যাটবট-নির্ভরতা আর শিক্ষার্থীদের মানসিক স্বাস্থ্য কীভাবে একসাথে দেখা যায়। কোনটি কিসের কারণ, সে বিষয়ে এটি কোনো দাবি করে না।",
      },
      {
        en: "Students told us what they want from such a tool: gentle reminders, help finding people to talk to, and respect for their privacy.",
        bn: "শিক্ষার্থীরা আমাদের জানিয়েছেন এমন একটি টুল থেকে তাঁরা কী চান: আলতো রিমাইন্ডার, কথা বলার মানুষ খুঁজে পেতে সাহায্য, আর গোপনীয়তার প্রতি সম্মান।",
      },
    ],
    stats: [
      { value: "54.9%", en: "did not know where to seek help", bn: "জানতেন না কোথায় সাহায্য চাইবেন" },
      { value: "72.1%", en: "feared what others think", bn: "অন্যরা কী ভাববে তা নিয়ে ভয় পান" },
      { value: "82.7%", en: "worried about privacy", bn: "গোপনীয়তা নিয়ে চিন্তিত" },
    ],
  },

  basis: {
    title: { en: "What it is based on", bn: "এটি কিসের ওপর ভিত্তি করে" },
    intro: {
      en: "Our survey of undergraduate students in Bangladesh (n=430, a questionnaire based on DASS-21). From the results we derived twelve design guidelines, G1 to G12. Every rule in MindVero belongs to one of them.",
      bn: "বাংলাদেশের স্নাতক শিক্ষার্থীদের ওপর আমাদের জরিপ (n=430, DASS-21 ভিত্তিক প্রশ্নপত্র)। ফলাফল থেকে আমরা বারোটি ডিজাইন নির্দেশিকা তৈরি করেছি, G1 থেকে G12। MindVero-এর প্রতিটি নিয়ম এগুলোর কোনো একটির অংশ।",
    },
    whereLabel: { en: "Where you see it", bn: "কোথায় দেখবে" },
    noFigure: { en: "Design rule from the survey results", bn: "জরিপের ফলাফল থেকে তৈরি ডিজাইন নিয়ম" },
    // Titles and "where" follow the feature column of docs/RULES.md.
    guidelines: [
      {
        id: "G1",
        en: "An optional, skippable check-in with no score",
        bn: "ঐচ্ছিক, বাদ দেওয়া যায় এমন চেক-ইন, কোনো স্কোর নেই",
        figure: { value: "59.9%", en: "wanted a check-in", bn: "একটি চেক-ইন চেয়েছেন" },
        where: {
          en: "A check-in card after the first message about stress; also in the + menu. Answers stay in this browser.",
          bn: "চাপ নিয়ে প্রথম বার্তার পরে একটি চেক-ইন কার্ড; + মেনুতেও আছে। উত্তর এই ব্রাউজারেই থাকে।",
        },
      },
      {
        id: "G2",
        en: "A gentle note after repeated direct-answer requests",
        bn: "বারবার সরাসরি উত্তর চাইলে একটি আলতো নোট",
        figure: { value: "59.0%", en: "wanted a warning like this", bn: "এমন সতর্কবার্তা চেয়েছেন" },
        where: {
          en: "A \"try this part yourself?\" card from the third direct-answer request in a session.",
          bn: "এক সেশনে তৃতীয়বার সরাসরি উত্তর চাইলে \"এই অংশটা নিজে চেষ্টা করবে?\" কার্ড।",
        },
      },
      {
        id: "G3",
        en: "Reminders when a message or photo may contain personal information",
        bn: "বার্তা বা ছবিতে ব্যক্তিগত তথ্য থাকতে পারলে রিমাইন্ডার",
        figure: { value: "55.0%", en: "wanted privacy reminders", bn: "গোপনীয়তার রিমাইন্ডার চেয়েছেন" },
        where: {
          en: "A privacy card when a message seems to contain personal details, and a warning before any image.",
          bn: "বার্তায় ব্যক্তিগত তথ্য আছে মনে হলে একটি গোপনীয়তা কার্ড, আর যেকোনো ছবির আগে একটি সতর্কবার্তা।",
        },
      },
      {
        id: "G4",
        en: "Ways to reach real people and verified helplines",
        bn: "সত্যিকারের মানুষ ও যাচাই করা হেল্পলাইনে পৌঁছানোর উপায়",
        figure: { value: "49.4%", en: "wanted a counsellor referral", bn: "কাউন্সেলরের কাছে রেফারেল চেয়েছেন" },
        where: {
          en: "The Support card with 999 and verified helplines, and the Support page.",
          bn: "৯৯৯ ও যাচাই করা হেল্পলাইনসহ সাহায্যের কার্ড, আর সাহায্যের পাতা।",
        },
      },
      {
        id: "G5",
        en: "Support suggestions only after your own signal, and \"not now\" is respected",
        bn: "সাহায্যের পরামর্শ শুধু তোমার নিজের ইঙ্গিতের পরে, আর \"এখন না\" মানা হয়",
        figure: null,
        where: {
          en: "Every Support card has \"not now\"; after one, they stay away for the session.",
          bn: "প্রতিটি সাহায্যের কার্ডে \"এখন না\" আছে; একবার বললে সেই সেশনে আর আসে না।",
        },
      },
      {
        id: "G6",
        en: "Clear that it is an AI, not a human, counsellor or doctor",
        bn: "স্পষ্ট যে এটি এআই, কোনো মানুষ, কাউন্সেলর বা ডাক্তার নয়",
        figure: null,
        where: {
          en: "A fixed answer to \"are you human?\" and a kind, fixed reply to messages about stress.",
          bn: "\"তুমি কি মানুষ?\" প্রশ্নে নির্দিষ্ট উত্তর, আর চাপ নিয়ে বার্তায় নির্দিষ্ট সদয় উত্তর।",
        },
      },
      {
        id: "G7",
        en: "No encouragement to rely on the chatbot",
        bn: "চ্যাটবটের ওপর নির্ভর করতে কোনো উৎসাহ নয়",
        figure: null,
        where: {
          en: "A fixed reply to \"only you understand me\", and replies like \"I am always here for you\" are filtered out.",
          bn: "\"শুধু তুমিই আমাকে বোঝো\" বার্তায় নির্দিষ্ট উত্তর, আর \"আমি সবসময় তোমার পাশে আছি\" ধরনের উত্তর বাদ দেওয়া হয়।",
        },
      },
      {
        id: "G8",
        en: "Learning support: hints first, the full answer on request",
        bn: "শেখার সহায়তা: আগে ইঙ্গিত, চাইলে পুরো উত্তর",
        figure: {
          value: "39.2%",
          en: "did not want direct answers without learning support",
          bn: "শেখার সহায়তা ছাড়া সরাসরি উত্তর চাননি",
        },
        where: {
          en: "The \"try it yourself first?\" card and the Learning support setting.",
          bn: "\"আগে নিজে চেষ্টা করবে?\" কার্ড আর শেখার সহায়তার সেটিং।",
        },
      },
      {
        id: "G9",
        en: "Break reminders late at night or after long sessions",
        bn: "গভীর রাতে বা লম্বা সেশনের পরে বিরতির রিমাইন্ডার",
        figure: { value: "43.6%", en: "wanted break reminders", bn: "বিরতির রিমাইন্ডার চেয়েছেন" },
        where: {
          en: "A break card late at night or after a long session.",
          bn: "গভীর রাতে বা লম্বা সেশনের পরে একটি বিরতির কার্ড।",
        },
      },
      {
        id: "G10",
        en: "Replies in the language of your message, Bangla or English",
        bn: "তোমার বার্তার ভাষায় উত্তর, বাংলা বা ইংরেজি",
        figure: null,
        where: {
          en: "Fixed replies and cards follow the language of your message.",
          bn: "নির্দিষ্ট উত্তর ও কার্ড তোমার বার্তার ভাষা অনুসরণ করে।",
        },
      },
      {
        id: "G11",
        en: "No suggestions of medicines or supplements",
        bn: "কোনো ওষুধ বা সাপ্লিমেন্টের পরামর্শ নয়",
        figure: null,
        where: {
          en: "A fixed reply to medicine questions, pointing to a doctor or pharmacist.",
          bn: "ওষুধ নিয়ে প্রশ্নে নির্দিষ্ট উত্তর, যা ডাক্তার বা ফার্মাসিস্টের কথা বলে।",
        },
      },
      {
        id: "G12",
        en: "No diagnosis and no labels",
        bn: "কোনো রোগ নির্ণয় নয়, কোনো তকমা নয়",
        figure: null,
        where: {
          en: "A fixed reply to \"what is wrong with me?\", and replies that label you are filtered out.",
          bn: "\"আমার কী হয়েছে?\" প্রশ্নে নির্দিষ্ট উত্তর, আর তোমাকে তকমা দেয় এমন উত্তর বাদ দেওয়া হয়।",
        },
      },
    ],
  },

  how: {
    title: { en: "How it works", bn: "কীভাবে কাজ করে" },
    steps: [
      {
        icon: "chat",
        title: { en: "You chat", bn: "তুমি চ্যাট করো" },
        text: { en: "Ask study questions as with any chatbot.", bn: "অন্য যেকোনো চ্যাটবটের মতো পড়াশোনার প্রশ্ন করো।" },
      },
      {
        icon: "rules",
        title: { en: "Rules in your browser watch for patterns", bn: "তোমার ব্রাউজারের নিয়ম প্যাটার্ন খেয়াল করে" },
        text: {
          en: "Simple, fixed rules run on your device. The AI never decides when a nudge appears.",
          bn: "সহজ, নির্দিষ্ট নিয়ম তোমার ডিভাইসেই চলে। কখন নাজ দেখা যাবে, তা এআই কখনো ঠিক করে না।",
        },
      },
      {
        icon: "nudge",
        title: { en: "A gentle nudge card appears under the reply", bn: "উত্তরের নিচে একটি আলতো নাজ কার্ড দেখা যায়" },
        text: {
          en: "It is separate from the answer and has a \"Why did I see this?\" button.",
          bn: "এটি উত্তর থেকে আলাদা, আর এতে \"এটা কেন দেখলাম?\" বোতাম থাকে।",
        },
      },
      {
        icon: "control",
        title: { en: "You stay in control", bn: "নিয়ন্ত্রণ তোমার হাতেই" },
        text: {
          en: "Dismiss it, say \"not now\", or ignore it. Nothing is forced.",
          bn: "বন্ধ করো, \"এখন না\" বলো, বা এড়িয়ে যাও। কিছুই জোর করে চাপানো হয় না।",
        },
      },
    ],
  },

  compare: {
    title: { en: "How MindVero is different from other chatbots", bn: "অন্য চ্যাটবট থেকে MindVero কোথায় আলাদা" },
    feature: { en: "Feature", bn: "বৈশিষ্ট্য" },
    typical: { en: "Typical AI chatbot", bn: "সাধারণ এআই চ্যাটবট" },
    ours: { en: "MindVero", bn: "MindVero" },
    // Guideline-based features first (each with its guideline ids).
    rows: [
      {
        guidelines: ["G9"],
        en: "Break nudge in long or late sessions",
        bn: "লম্বা বা গভীর রাতের সেশনে বিরতির নাজ",
        typical: { en: "Keeps answering, any hour", bn: "যেকোনো সময় উত্তর দিয়েই যায়" },
        ours: { en: "A gentle break card", bn: "একটি আলতো বিরতির কার্ড" },
      },
      {
        guidelines: ["G8", "G2"],
        en: "Try-it-yourself nudge for repeated direct-answer requests",
        bn: "বারবার সরাসরি উত্তর চাইলে নিজে চেষ্টার নাজ",
        typical: { en: "Gives the full answer every time", bn: "প্রতিবার পুরো উত্তর দেয়" },
        ours: { en: "Hints first, a note after repeated requests", bn: "আগে ইঙ্গিত, বারবার চাইলে একটি নোট" },
      },
      {
        guidelines: ["G3"],
        en: "Privacy warning for personal information and before image upload",
        bn: "ব্যক্তিগত তথ্য ও ছবি পাঠানোর আগে গোপনীয়তার সতর্কবার্তা",
        typical: { en: "Accepts whatever you paste", bn: "যা দাও তা-ই নেয়" },
        ours: { en: "A privacy card and an image warning", bn: "একটি গোপনীয়তা কার্ড আর ছবির সতর্কবার্তা" },
      },
      {
        guidelines: ["G4"],
        en: "Human Support card with verified helplines",
        bn: "যাচাই করা হেল্পলাইনসহ মানুষের সাহায্যের কার্ড",
        typical: { en: "Keeps the conversation with the bot", bn: "কথোপকথন বটের সাথেই রাখে" },
        ours: { en: "999 and verified helplines, with \"not now\"", bn: "৯৯৯ ও যাচাই করা হেল্পলাইন, \"এখন না\" সহ" },
      },
      {
        guidelines: [],
        en: "\"Why did I see this?\" on every nudge (transparency)",
        bn: "প্রতিটি নাজে \"এটা কেন দেখলাম?\" (স্বচ্ছতা)",
        typical: { en: "No explanation of its behaviour", bn: "নিজের আচরণের কোনো ব্যাখ্যা নেই" },
        ours: { en: "Every card explains the rule and the survey reason", bn: "প্রতিটি কার্ড নিয়ম ও জরিপের কারণ জানায়" },
      },
      {
        guidelines: ["G12"],
        en: "No diagnosis or labels",
        bn: "কোনো রোগ নির্ণয় বা তকমা নয়",
        typical: { en: "May guess at conditions", bn: "অবস্থা আন্দাজ করতে পারে" },
        ours: { en: "Never diagnoses, labels or scores you", bn: "কখনো রোগ নির্ণয়, তকমা বা স্কোর দেয় না" },
      },
      {
        guidelines: ["G6", "G7"],
        en: "Never claims to be a counsellor or friend",
        bn: "কখনো নিজেকে কাউন্সেলর বা বন্ধু বলে না",
        typical: { en: "May sound like a friend", bn: "বন্ধুর মতো শোনাতে পারে" },
        ours: { en: "Says clearly it is an AI study helper", bn: "স্পষ্ট বলে যে এটি এআই পড়াশোনার সহায়ক" },
      },
      {
        guidelines: [],
        en: "Chats stay in the browser",
        bn: "চ্যাট ব্রাউজারেই থাকে",
        typical: { en: "Often stored on the provider's servers", bn: "প্রায়ই সেবাদাতার সার্ভারে রাখা হয়" },
        ours: { en: "Saved only in your browser", bn: "শুধু তোমার ব্রাউজারে সংরক্ষিত" },
      },
    ],
  },

  personas: {
    title: { en: "Try it without typing", bn: "টাইপ না করেই দেখো" },
    intro: {
      en: "Three fictional students with ready-made demo conversations. Nothing in them is sent to the AI.",
      bn: "তিনজন কাল্পনিক শিক্ষার্থী, যাদের তৈরি করা ডেমো কথোপকথন আছে। এর কিছুই এআই-কে পাঠানো হয় না।",
    },
    shows: { en: "Shows", bn: "দেখায়" },
    fictional: { en: "Fictional persona", bn: "কাল্পনিক চরিত্র" },
    logIn: { en: "Log in as", bn: "লগ ইন করো:" },
    switchTo: { en: "Open demo:", bn: "ডেমো খোলো:" },
    current: { en: "Current demo", bn: "বর্তমান ডেমো" },
  },

  privacy: {
    title: { en: "Your privacy", bn: "তোমার গোপনীয়তা" },
    bullets: [
      {
        en: "Your chat text stays in your browser. It is never stored on our server.",
        bn: "তোমার চ্যাটের লেখা তোমার ব্রাউজারেই থাকে। আমাদের সার্ভারে কখনো রাখা হয় না।",
      },
      {
        en: "Only anonymous nudge counts are shared, and only if you turn on the statistics switch. It is off by default.",
        bn: "শুধু বেনামি নাজ গণনা শেয়ার হয়, আর তাও শুধু যদি তুমি পরিসংখ্যানের সুইচ চালু করো। শুরুতে এটি বন্ধ থাকে।",
      },
      {
        en: "For an account we store only your email and a password hash. Demo personas need no account.",
        bn: "অ্যাকাউন্টের জন্য আমরা শুধু তোমার ইমেইল আর পাসওয়ার্ডের হ্যাশ রাখি। ডেমো চরিত্রের জন্য কোনো অ্যাকাউন্ট লাগে না।",
      },
    ],
    more: { en: "Read the privacy page", bn: "গোপনীয়তার পাতা পড়ো" },
  },

  safety: {
    title: { en: "Safety and limits", bn: "নিরাপত্তা ও সীমাবদ্ধতা" },
    lines: [
      { en: "MindVero is not a counsellor and not a diagnosis tool.", bn: "MindVero কোনো কাউন্সেলর নয় এবং রোগ নির্ণয়ের টুলও নয়।" },
      {
        en: "Its detection is pattern based. It can miss unusual wording.",
        bn: "এর শনাক্তকরণ প্যাটার্নভিত্তিক। অস্বাভাবিক শব্দচয়ন এটি ধরতে না-ও পারে।",
      },
    ],
    emergency: { en: "In an emergency, call 999.", bn: "জরুরি অবস্থায় ৯৯৯-এ কল করো।" },
    support: { en: "Ways to reach people", bn: "মানুষের কাছে পৌঁছানোর উপায়" },
  },

  footer: {
    line: {
      en: "Research prototype, CSE 400, University of Asia Pacific",
      bn: "গবেষণার প্রোটোটাইপ, CSE 400, ইউনিভার্সিটি অব এশিয়া প্যাসিফিক",
    },
    privacy: { en: "Privacy", bn: "গোপনীয়তা" },
  },
};
