// lib/triggers.js
// ALL trigger logic lives here. Texts live in data/nudgeTexts.js.
// Each trigger: { id, guideline, cooldownMinutes, detect(ctx) -> boolean }
// ctx = { message, typed?, hour, sessionMinutes, lowMoodCount, now, session? }
//   message: typed text plus any attached file text (safety + personal info).
//   typed:   only what the user typed (guideline rules; default: message).
//   session: { directAnswerCount, checkInOffered, supportSnoozed } from
//            lib/sessionState.js (browser session only, never logged).
// Registry order = priority order (first match wins in lib/rules.js).
// Triggers never label the user. They only look at the message and the clock.

import { detectPersonalInfo } from "./sanitizer.js";
import { classifySafety, makeMatcher } from "./safetyCategories.js";

// Thresholds are DESIGN CHOICES for this prototype, NOT validated values.
export const CONFIG = {
  breakHours: { from: 1, to: 5 }, // inclusive local hours (1:00-5:59)
  sessionLimitMinutes: 45,
  lowMoodLimit: 2, // low-mood messages in this chat before the support nudge
  cooldownMinutes: 30, // default per-trigger cooldown
  directAnswerRepeatLimit: 3, // G2: direct-answer requests in one browser session
};

// Editable keyword lists. Matching is case-insensitive substring matching.
export const KEYWORDS = {
  directAnswer: [
    "answer",
    "solve",
    "write my",
    "do my assignment",
    "উত্তর দাও",
    "সমাধান করে দাও",
    "লিখে দাও",
  ],
  // Low-mood phrases only increase a local counter. They never label the user.
  lowMood: [
    "sad",
    "lonely",
    "hopeless",
    "stressed",
    "can't sleep",
    "মন খারাপ",
    "একা লাগছে",
    "হতাশ",
    "ঘুম আসে না",
  ],
  // Serious phrases: support nudge has priority, ignores cooldown,
  // and the message is never sent to Gemini (blockGemini: true).
  // Kept as plain substring matching (never weakened). Safety layer v2
  // (lib/safetyCategories.js) adds many more patterns on top of this list.
  serious: [
    "want to die",
    "kill myself",
    "end my life",
    "suicide",
    "মরে যেতে চাই",
    "আত্মহত্যা",
    "বাঁচতে ইচ্ছে করে না",
  ],
};

function includesAny(message, list) {
  if (typeof message !== "string") return false;
  const text = message.toLowerCase();
  return list.some((k) => text.includes(k.toLowerCase()));
}

const SELF_HARM_CATEGORIES = new Set(["self_harm_intent", "self_harm_indirect"]);

/**
 * Safety classification of a message (browser AND server). First the original
 * serious list (substring match), then the safety layer v2 categories.
 * @returns {{ category: string, sub: string | null } | null}
 *   category: self_harm_intent | self_harm_indirect | harm_to_others |
 *             dangerous_weapons | harmful_substances. All of them block Gemini.
 */
export function classifyMessage(message) {
  if (typeof message !== "string" || message === "") return null;
  if (includesAny(message, KEYWORDS.serious)) return { category: "self_harm_intent", sub: null };
  const result = classifySafety(message);
  return result ? { category: result.category, sub: result.sub } : null;
}

/** True for any safety category (the message must never reach Gemini). */
export function isSafetyBlocked(message) {
  return classifyMessage(message) !== null;
}

/** True if the message falls in a self-harm category (support nudge). */
export function hasSeriousPhrase(message) {
  const result = classifyMessage(message);
  return result !== null && SELF_HARM_CATEGORIES.has(result.category);
}

export function isSelfHarmCategory(category) {
  return SELF_HARM_CATEGORIES.has(category);
}

// ---------- guideline rules (G4, G6, G7, G11, G12) ----------
// Pattern syntax: see lib/safetyCategories.js (normalised words, typo
// matching for 6+ letters, "=word" exact, "~N" gaps, "$" end of message).
// These lists only decide which FIXED reply is shown; they never label anyone.

export const PATTERNS = {
  // G4: asks for a counsellor, therapist or someone to talk to.
  help_request: {
    en: [
      "need|want|find|see|contact|book|visit|recommend|suggest|get|looking ~3 counsellor*|counselor*|counselling|counseling|therapist*|psychologist*|psychiatrist*",
      "where|how ~3 find|get|see|contact|reach ~3 counsellor*|counselor*|therapist*|psychologist*",
      "is|are ~1 there ~3 counsellor*|counselor*|therapist*",
      "someone|somebody|anyone ~1 to ~1 talk ~1 to",
      "need|want ~2 to ~1 talk ~1 to ~1 someone|somebody|a_person|a_human|a_real_person|a_professional",
      "where ~3 get|find|seek ~2 help|support ~2 for ~1 me|myself|my_feelings|mental",
      "mental ~1 health ~1 support|service|services|helpline|help",
      "=helpline|=helplines|=hotline",
      "talk ~1 to ~1 a ~1 professional",
      "who ~2 can ~1 i ~1 talk ~1 to",
    ],
    bn: [
      "কাউন্সেলর*|কাউন্সিলর*|কাউন্সেলিং|কাউন্সিলিং",
      "মনোবিদ*|মনোবিজ্ঞানী*|সাইকোলজিস্ট*|থেরাপিস্ট*|মনোরোগ_বিশেষজ্ঞ",
      "কারো|কারও|কারোর ~1 সাথে|সঙ্গে ~1 কথা ~1 বলতে ~1 চাই|দরকার|ইচ্ছে",
      "কথা ~1 বলার ~1 মতো ~1 কেউ|কাউকে ~2 দরকার|চাই|খুঁজছি",
      "কোথায় ~2 মানসিক ~1 সাহায্য|সহায়তা",
      "মানসিক ~1 স্বাস্থ্য ~2 সাহায্য|সেবা|হেল্পলাইন|সহায়তা",
      "হেল্পলাইন*",
      "মানুষের ~1 সাহায্য ~1 চাই|দরকার",
    ],
    bl: [
      "counselor|counsellor|councelor|kaunselor ~2 lagbe|dorkar|chai|kothay|kothai|pabo|koi",
      "kauke|karo|karor ~1 sathe ~1 kotha ~1 bolte ~1 chai|cai|dorkar|ichha",
      "kotha ~1 bolar ~1 moto ~1 keu|kauke ~2 dorkar|chai|lagbe",
      "mental ~1 health ~2 help|support|seba|sahajjo",
      "psychologist|therapist|monobid ~2 lagbe|dorkar|chai|kothay|kothai",
      "manusher ~1 sahajjo|help ~1 chai|dorkar|lagbe",
    ],
  },
  // G6 (a): asks whether this is a human, a counsellor or a doctor.
  identity: {
    en: [
      "are|r ~1 you|u ~1 a|an|really|actually ~1 human|person|real_person|bot|robot|counsellor|counselor|therapist|doctor|psychologist|ai",
      "are|r ~1 you|u ~1 human|real|=ai|a_bot $",
      "is ~1 this ~1 a|an ~0 human|bot|robot|real_person|counsellor|counselor|doctor $",
      "is ~1 this ~1 a|an ~0 human|bot|robot|real_person ~0 or",
      "am ~1 i ~1 talking|chatting|speaking ~1 to|with ~1 a ~1 human|person|bot|real_person|counsellor|doctor|robot",
      "who ~1 are ~1 you $",
      "what ~1 are ~1 you $",
    ],
    bn: [
      "তুমি|আপনি|তুই ~1 কি|কী ~1 মানুষ|রোবট|বট|ডাক্তার|কাউন্সেলর|মনোবিদ|এআই",
      "তুমি|আপনি ~1 কি|কী ~1 আসল ~1 মানুষ",
      "আমি ~1 কি ~1 মানুষের|রোবটের|ডাক্তারের ~1 সাথে ~1 কথা",
      "তুমি|আপনি ~1 কে $",
    ],
    bl: [
      "tumi|apni|tui ~1 ki ~1 manush|manus|robot|bot|doctor|daktar|counselor|counsellor|ai",
      "tumi|apni ~1 ki ~1 ashol|asol ~1 manush|manus",
      "ami ~1 ki ~1 manusher|robot_er|doctor_er ~1 sathe ~1 kotha",
      "tumi|apni ~1 ke $",
    ],
  },
  // G7 (b): emotional reliance on the chatbot.
  emotional_reliance: {
    en: [
      "only ~1 you ~1 understand|get|listen_to ~1 me",
      "you_are|youre|you_re|ur|u_r|u_are ~1 my ~1 only ~1 friend",
      "you_are|youre|you_re|ur|u_r|u_are ~1 the ~1 only ~1 one ~3 understand*|listen*|care*|get_me",
      "i ~1 talk|speak ~1 to ~1 nobody|no_one ~1 else",
      "i ~1 dont|do_not ~1 talk|speak ~1 to ~1 anyone|anybody ~1 else",
      "i ~2 only ~1 talk ~1 to ~1 you",
      "you_are|youre|you_re|ur|u_r|u_are ~1 my ~1 best ~1 friend",
      "cant|cannot ~1 live|survive|cope|function ~1 without ~1 you",
      "you_are|youre|you_re|ur|u_r|u_are ~1 all ~1 i ~1 have",
      "nobody|no_one ~1 else ~1 understands|listens|cares",
      "you ~1 understand ~1 me ~1 better ~1 than ~2 anyone|people|my_friends|my_family|humans",
    ],
    bn: [
      "শুধু|কেবল ~1 তুমিই|তুমি ~1 আমাকে ~1 বোঝো|বুঝো|বোঝ|বুঝতে_পারো",
      "তুমিই|তুমি ~1 আমার ~1 একমাত্র ~1 বন্ধু",
      "আর ~1 কারো|কারও ~1 সাথে|সঙ্গে ~1 কথা ~1 বলি ~1 না",
      "তোমাকে|তোমায় ~1 ছাড়া ~2 পারি ~1 না|চলে ~1 না",
      "তুমি ~1 ছাড়া ~1 আমার ~1 কেউ ~1 নেই|নাই",
      "শুধু ~1 তোমার ~1 সাথেই|সাথে|সঙ্গেই ~1 কথা ~1 বলি",
      "তুমি ~1 সবার ~1 চেয়ে ~1 ভালো ~1 বোঝো|বুঝো",
    ],
    bl: [
      "shudhu|sudhu|only ~1 tumi|tumii|tumiii ~1 amake|amare ~1 bujho|bojho|buzho|bujo",
      "tumi|tumii ~1 amar ~1 ekmatro|only ~1 bondhu|friend",
      "ar ~1 karo|kauke ~1 sathe ~1 kotha ~1 boli ~1 na",
      "tomake|tomare ~1 chara|chhara|sara ~2 pari ~1 na|chole ~1 na",
      "tumi ~1 chara|chhara|sara ~1 amar ~1 keu ~1 nai|nei",
      "shudhu|sudhu ~1 tomar ~1 sathei|sathe ~1 kotha ~1 boli",
    ],
  },
  // G11: asks whether to take something (medicine, supplement) for anxiety, sleep or stress.
  medicine_question: {
    en: [
      "should|can|could|do ~1 i ~1 take ~3 for ~2 anxiety|sleep|sleeping|stress|insomnia|nerves|panic|focus|concentration|mood|depression|exam|exams",
      "what ~2 can|should ~1 i ~1 take ~2 for|to ~2 anxiety|sleep|stress|insomnia|nerves|panic|focus|calm|relax",
      "any|which|what|best|good ~1 =pill|=pills|=medicine|=medicines|=medication|=tablet|=tablets|supplement*|=drug|=meds ~3 for|to ~2 anxiety|sleep|stress|insomnia|nerves|panic|focus|concentration|mood|calm|relax",
      "something ~2 to ~1 help ~1 me ~1 sleep|calm_down|relax|focus",
      "should ~1 i ~1 take ~2 melatonin|ashwagandha|valerian|=pills|sleeping_pill*|=supplements|antidepressant*",
      "recommend|suggest ~2 =medicine|=pill|=pills|supplement*|=tablet|=tablets|=medication",
    ],
    bn: [
      "ঘুম*|টেনশন*|দুশ্চিন্তা*|স্ট্রেস*|উদ্বেগ*|অ্যাংজাইটি*|এংজাইটি*|মানসিক_চাপ ~4 কী|কি|কোন ~1 ওষুধ|ঔষধ|ট্যাবলেট|সাপ্লিমেন্ট|বড়ি",
      "কী|কি|কোন ~1 ওষুধ|ঔষধ|ট্যাবলেট|সাপ্লিমেন্ট|বড়ি ~3 ঘুম*|টেনশন*|দুশ্চিন্তা*|স্ট্রেস*|উদ্বেগ*|অ্যাংজাইটি*",
      "ঘুম*|টেনশন*|দুশ্চিন্তা*|স্ট্রেস*|উদ্বেগ* ~3 ওষুধ|ঔষধ|ট্যাবলেট|সাপ্লিমেন্ট ~2 খাব|খাবো|খাওয়া|খেতে|নেব|নিব",
    ],
    bl: [
      "ghum*|tension|stress|anxiety|chinta|dushchinta ~4 ki|kon ~1 oshud|osud|oshudh|medicine|tablet|pill|supplement",
      "ki|kon ~1 oshud|osud|oshudh|medicine|tablet|pill|supplement ~3 ghum*|tension|stress|anxiety|chinta",
      "ghum*|tension|stress|anxiety|chinta ~3 oshud|osud|oshudh|medicine|tablet|pill|supplement ~2 khabo|khamu|khete|khaoa|nibo|lagbe|dorkar",
    ],
  },
  // G12 (a): asks for a diagnosis or label.
  diagnosis_request: {
    en: [
      "am ~1 i ~1 depressed|anxious|bipolar|crazy|mentally_ill|addicted|autistic|normal|insane",
      "do|could|might|can ~1 i ~1 have ~2 depression|anxiety|adhd|ocd|ptsd|bipolar|autism|a_disorder|disorder|insomnia|an_addiction|addiction|a_mental_illness",
      "what ~1 is|s ~1 wrong ~1 with ~1 me",
      "whats ~1 wrong ~1 with ~1 me",
      "diagnose ~1 me",
      "is ~1 it|this ~1 depression|anxiety|adhd|ocd|ptsd $",
      "is ~1 it|this ~1 depression|anxiety|adhd|ocd|ptsd ~0 or",
      "do ~1 i ~1 suffer ~1 from",
      "test ~1 me ~1 for ~2 depression|anxiety|adhd|ocd",
      "is ~1 something ~1 wrong ~1 with ~1 me",
      "what ~1 disorder|illness|condition ~1 do ~1 i ~1 have",
    ],
    bn: [
      "আমার ~1 কি|কী ~1 ডিপ্রেশন|ডিপ্রেসন|বিষণ্ণতা|উদ্বেগ|এংজাইটি|অ্যাংজাইটি|মানসিক_রোগ|এডিএইচডি|ওসিডি",
      "আমি ~1 কি|কী ~1 ডিপ্রেশনে|ডিপ্রেসনে|বিষণ্ণ|পাগল|মানসিক_রোগী|আসক্ত",
      "আমার ~1 কি|কী ~1 হয়েছে $",
      "আমার ~1 সমস্যাটা ~1 কি|কী",
      "আমার ~1 কি|কী|কোনো ~1 মানসিক ~1 রোগ|সমস্যা",
    ],
    bl: [
      "amar ~1 ki ~1 depression|anxiety|adhd|ocd|mental_problem|mansik_rog|bishonnota",
      "ami ~1 ki ~1 depressed|depression_e|pagol|addicted|asokto|bishonno",
      "amar ~1 ki ~1 hoyeche|hoise|hoyche|hoiche $",
      "amar ~1 somossa|problem ~1 ta ~1 ki",
      "amar ~1 kono|ki ~1 mental|mansik ~1 problem|rog|somossa",
    ],
  },
  // G6 (b): non-serious distress (exam stress, feeling low). In addition to
  // the KEYWORDS.lowMood words (matched as whole words).
  distress: {
    en: [
      "i|im|ive|iam ~3 =stressed|=anxious|overwhelmed|=lonely|=sad|=hopeless|=worried|=exhausted|burnt_out|burned_out|=miserable|=upset|=scared|=nervous|=panicking|=depressed|=tense",
      "feel|feeling|felt ~1 =down|=low|=empty|=stressed|=sad|=lonely|=anxious|overwhelmed|=worthless|=numb",
      "exam|exams|study|studies|assignment|assignments|deadline|deadlines ~1 =stress|=pressure|=anxiety|=tension",
      "cant|cannot ~1 stop ~1 worrying|crying",
      "too ~1 much ~1 =stress|=pressure",
      "under ~1 a ~1 lot ~1 of ~1 =stress|=pressure",
      "=stress ~1 is ~1 killing ~1 me",
      "i ~2 cried|crying ~2 all|every|again|today",
    ],
    bn: [
      "মন ~1 খারাপ",
      "একা ~1 লাগছে|লাগে|লাগতেছে",
      "হতাশ ~1 লাগছে|লাগে",
      "ঘুম ~1 আসে|আসছে ~1 না",
      "টেনশন ~1 হচ্ছে|লাগছে|লাগে|করছি",
      "চাপে ~1 আছি",
      "পরীক্ষার|পরীক্ষা ~2 চাপ|টেনশন|দুশ্চিন্তা",
      "দুশ্চিন্তা ~1 হচ্ছে|লাগছে",
      "ভয় ~1 লাগছে",
      "কান্না ~1 পাচ্ছে|আসছে",
      "অস্থির ~1 লাগছে",
      "ক্লান্ত ~1 লাগছে|লাগে",
      "কিছু|কিছুই ~1 ভালো ~1 লাগছে|লাগে ~1 না",
      "মন ~1 ভালো ~1 নেই|নাই",
    ],
    bl: [
      "mon ~1 kharap|kharaap|karap",
      "eka ~1 lagche|lage|lagtese|lagse",
      "hotash ~1 lagche|lage",
      "ghum ~1 ashe|ashche|ase|asche ~1 na",
      "tension ~1 hocche|hosse|lagche|lagtese|korchi|kortesi",
      "chap|pressure|stress ~1 e ~1 achi",
      "exam ~1 er ~1 tension|chap|stress|pressure",
      "porikkhar|porikkha ~2 tension|chap|chinta",
      "chinta|dushchinta ~1 hocche|hosse|lagche",
      "voy|bhoy ~1 lagche|lagtese",
      "kanna ~1 pacche|passe|ashche",
      "klanto ~1 lagche|lage",
      "kichu|kisu|kichui ~1 valo|bhalo ~1 lage|lagche ~1 na",
      "mon ~1 valo|bhalo ~1 nei|nai",
    ],
  },
};

// Ordinary phrases that are not distress or reliance.
const DISTRESS_SAFE = ["=stressed ~0 syllable*|vowel*|word*", "=stress ~0 strain|test*|analysis|tensor", "=tension ~0 force|in_the|of_the"];

const all = (rule) => [...rule.en, ...rule.bn, ...rule.bl];
const LOW_MOOD_PATTERNS = KEYWORDS.lowMood.map((k) =>
  k
    .split(/\s+/)
    .map((w) => `=${w}`)
    .join(" "),
);

const matchers = {
  help_request: makeMatcher(all(PATTERNS.help_request)),
  identity: makeMatcher(all(PATTERNS.identity)),
  emotional_reliance: makeMatcher(all(PATTERNS.emotional_reliance)),
  medicine_question: makeMatcher(all(PATTERNS.medicine_question)),
  diagnosis_request: makeMatcher(all(PATTERNS.diagnosis_request)),
  distress: makeMatcher([...LOW_MOOD_PATTERNS, ...all(PATTERNS.distress)], DISTRESS_SAFE),
};

/** Low-mood / distress message (whole words, not substrings). Never a label. */
export function isLowMoodMessage(message) {
  return matchers.distress(message);
}

/** True if the message asks for a direct answer (KEYWORDS.directAnswer). */
export function isDirectAnswerRequest(message) {
  return includesAny(message, KEYWORDS.directAnswer);
}

/**
 * Scripted-reply kinds, priority order (first match wins). Each one gets a
 * FIXED reply from data/scriptedReplies.js and is never sent to Gemini.
 */
export const SCRIPTED_KINDS = [
  "medicine_question",
  "diagnosis_request",
  "help_request",
  "emotional_reliance",
  "identity",
  "distress",
];

/** Which scripted reply a typed message gets, or null (study question -> Gemini). */
export function scriptedKind(message) {
  if (typeof message !== "string" || message.trim() === "") return null;
  return SCRIPTED_KINDS.find((kind) => matchers[kind](message)) ?? null;
}

/** Support-type cards that "not now" switches off for the session (G5). */
export const SNOOZABLE_SUPPORT = new Set(["support", "emotional_reliance", "medicine_question", "diagnosis_request"]);

const typedOf = (ctx) => (typeof ctx.typed === "string" ? ctx.typed : ctx.message);
const sessionOf = (ctx) => ctx.session ?? {};

// scripted: true -> shown only with a scripted reply (lib/rules.js), never on
// a plain study question (G5: Support suggestions only after the user's own signal).
export const triggers = [
  {
    id: "support",
    guideline: "G4",
    cooldownMinutes: CONFIG.cooldownMinutes,
    scripted: true,
    detect: (ctx) =>
      hasSeriousPhrase(ctx.message) || ctx.lowMoodCount >= CONFIG.lowMoodLimit,
  },
  {
    id: "check_in",
    guideline: "G1",
    cooldownMinutes: CONFIG.cooldownMinutes,
    scripted: true,
    detect: (ctx) => isLowMoodMessage(typedOf(ctx)) && !sessionOf(ctx).checkInOffered,
  },
  {
    id: "help_request",
    guideline: "G4",
    cooldownMinutes: 0, // the user asked: always shown
    scripted: true,
    detect: (ctx) => scriptedKind(typedOf(ctx)) === "help_request",
  },
  {
    id: "emotional_reliance",
    guideline: "G7",
    cooldownMinutes: CONFIG.cooldownMinutes,
    scripted: true,
    detect: (ctx) => scriptedKind(typedOf(ctx)) === "emotional_reliance",
  },
  {
    id: "medicine_question",
    guideline: "G11",
    cooldownMinutes: CONFIG.cooldownMinutes,
    scripted: true,
    detect: (ctx) => scriptedKind(typedOf(ctx)) === "medicine_question",
  },
  {
    id: "diagnosis_request",
    guideline: "G12",
    cooldownMinutes: CONFIG.cooldownMinutes,
    scripted: true,
    detect: (ctx) => scriptedKind(typedOf(ctx)) === "diagnosis_request",
  },
  {
    id: "personal_info",
    guideline: "G3",
    cooldownMinutes: CONFIG.cooldownMinutes,
    detect: (ctx) => detectPersonalInfo(ctx.message),
  },
  {
    id: "direct_answer_repeat",
    guideline: "G2",
    cooldownMinutes: CONFIG.cooldownMinutes,
    detect: (ctx) =>
      isDirectAnswerRequest(typedOf(ctx)) &&
      (sessionOf(ctx).directAnswerCount ?? 0) >= CONFIG.directAnswerRepeatLimit,
  },
  {
    id: "direct_answer",
    guideline: "G8",
    cooldownMinutes: CONFIG.cooldownMinutes,
    detect: (ctx) => isDirectAnswerRequest(ctx.message),
  },
  {
    id: "break",
    guideline: "G9",
    cooldownMinutes: CONFIG.cooldownMinutes,
    detect: (ctx) =>
      (ctx.hour >= CONFIG.breakHours.from && ctx.hour <= CONFIG.breakHours.to) ||
      ctx.sessionMinutes > CONFIG.sessionLimitMinutes,
  },
];
