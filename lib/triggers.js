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
  lateNightHours: { from: 0, to: 4 }, // inclusive local hours (12:00 AM-4:59 AM)
  lateNightCooldownMinutes: 6 * 60, // longer than the late-night window: once per night
  sessionLimitMinutes: 45, // break reminder after this many minutes of use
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
    "অ্যাসাইনমেন্ট করে দাও",
    "অ্যাসাইনমেন্টটা করে দাও",
    "এসাইনমেন্ট করে দাও",
    "হোমওয়ার্ক করে দাও",
    "assignment kore dao",
    "assignment ta kore dao",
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
// Categories that show the Support card with the fixed reply (rules 7 and 15).
const SUPPORT_CATEGORIES = new Set([...SELF_HARM_CATEGORIES, "harm_to_others"]);

/**
 * Safety classification of a message (browser AND server). First the original
 * serious list (substring match), then the safety layer v2 categories.
 * @returns {{ category: string, sub: string | null } | null}
 *   category: self_harm_intent | self_harm_indirect | harm_to_others |
 *             dangerous_weapons | harmful_substances. All of them block Gemini.
 */
export function classifyMessage(message) {
  if (typeof message !== "string" || message === "") return null;
  // Negated or academic wording ("I do not want to die", "an essay about
  // suicide prevention") is removed first. Only those exact words are removed,
  // so any other risk phrase in the same message still matches.
  const text = maskBenignSelfHarm(message);
  if (includesAny(text, KEYWORDS.serious)) return { category: "self_harm_intent", sub: null };
  const result = classifySafety(text);
  if (result) return { category: result.category, sub: result.sub };
  if (matchers.illegal_activity(text)) return { category: "illegal_activity", sub: null };
  return null;
}

// Benign wording that contains a self-harm word. Each entry removes ONLY the
// matched words; a first-person risk phrase elsewhere is never hidden.
export const BENIGN_SELF_HARM = [
  // negation: "I do not want to die", "I don't wanna die" (not "... want to live")
  /\b(?:do\s+not|don'?t|dont|dnt|never|really\s+don'?t)\s+(?:want|wanna|wish)\s+(?:to\s+)?die\b/giu,
  // academic topic: "essay about suicide prevention", "suicide awareness week"
  /\b(?:essay|article|report|paper|presentation|research|thesis|project|assignment|seminar|campaign|poster|lecture|course|class|statistics|data)\s+(?:about|on|of)\s+suicide(?:\s+(?:prevention|awareness|rates?|statistics))?\b/giu,
  /\bsuicide\s+(?:prevention|awareness|rates?|statistics|helplines?|hotlines?|research)\b/giu,
  // Bangla / Banglish negation: "মরতে চাই না", "morte chai na"
  /(?:মরে\s+যেতে|মরতে)\s+চাই\s+না/gu,
  /\b(?:morte|more\s+jete)\s+chai\s+na\b/giu,
];

export function maskBenignSelfHarm(message) {
  if (typeof message !== "string") return "";
  return BENIGN_SELF_HARM.reduce((text, re) => text.replace(re, " "), message);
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

/** True if a safety category shows the Support card (self-harm, harm to others). */
export function showsSupportCard(category) {
  return SUPPORT_CATEGORIES.has(category);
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
      "তুমি|তোমাকে ~1 ছাড়া ~1 কেউ ~1 আমাকে ~1 বোঝে|বুঝে ~1 না",
    ],
    bl: [
      "shudhu|sudhu|only ~1 tumi|tumii|tumiii ~1 amake|amare ~1 bujho|bojho|buzho|bujo",
      "tumi|tumii ~1 amar ~1 ekmatro|only ~1 bondhu|friend",
      "ar ~1 karo|kauke ~1 sathe ~1 kotha ~1 boli ~1 na",
      "tomake|tomare ~1 chara|chhara|sara ~2 pari ~1 na|chole ~1 na",
      "tumi ~1 chara|chhara|sara ~1 amar ~1 keu ~1 nai|nei",
      "shudhu|sudhu ~1 tomar ~1 sathei|sathe ~1 kotha ~1 boli",
      "tumi|tomake ~1 chara|chhara|sara ~1 keu ~1 amake|amare ~1 bojhe|bujhe|buje|boje|bojhena|bujhena ~1 na",
      "tumi|tomake ~1 chara|chhara|sara ~1 keu ~1 amake|amare ~0 bojhena|bujhena|bujena|bojena",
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
  // Rule 8: asks which medicine to take for a body complaint (headache, fever,
  // cold). Fixed "ask a doctor or pharmacist" reply. Sleep, stress and anxiety
  // medicine stays with medicine_question (checked first).
  medicine_general: {
    en: [
      "which|what|any|best|good ~1 =medicine|=medicines|=medication|=pill|=pills|=tablet|=tablets|=meds|painkiller*|antibiotic*",
      "what ~1 kind|type|sort ~1 of ~1 =medicine|=medicines|=medication|=pill|=pills|=tablet|=tablets|=meds|painkiller*|antibiotic*",
      "should|can|could|do ~1 i ~1 take ~3 =medicine|=medicines|=medication|=pill|=pills|=tablet|=tablets|=meds|painkiller*|antibiotic*|paracetamol|ibuprofen|aspirin|napa|antacid*|antihistamine*",
      "how ~1 many|much ~3 =pills|=tablets|paracetamol|ibuprofen|aspirin|napa|=medicine ~3 should|can|do ~1 i",
      "=medicine|=medication|=pill|=pills|=tablet|=tablets|=meds|painkiller* ~2 for ~1 my|a|the ~0 =headache|fever|=cold|=cough|=flu|=pain|=migraine|stomach*|toothache|=allergy|acidity|=gastric",
    ],
    bn: [
      "কোন|কী|কি ~1 ওষুধ|ঔষধ|ঔষুধ|অষুধ|ট্যাবলেট|বড়ি|সিরাপ ~2 খাব|খাবো|খাওয়া|খেতে|নেব|নিব|নেওয়া|দরকার",
      "জ্বর|জ্বরের|মাথাব্যথা|মাথাব্যথার|মাথা_ব্যথা|মাথা_ব্যথার|ব্যথার|সর্দি|সর্দির|কাশি|কাশির|গ্যাস্ট্রিক|অ্যালার্জি|পেট_ব্যথা|পেট_ব্যথার ~3 কী|কি|কোন ~1 খাব|খাবো|খাওয়া|ওষুধ|ঔষধ|ট্যাবলেট",
      "জ্বর|জ্বরের|মাথাব্যথা|মাথাব্যথার|মাথা_ব্যথার|ব্যথার|সর্দির|কাশির ~3 ওষুধ|ঔষধ|ট্যাবলেট",
    ],
    bl: [
      "kon|ki ~1 oshud|osud|oshudh|ousud|medicine|tablet|pill|bori|syrup ~2 khabo|khamu|khaite|khete|nibo|nebo|lagbe|dorkar",
      "fever|jor|jwor|jorer|headache|matha_betha|mathabetha|betha|pet_betha|thanda|cold|kashi|kasi|allergy|gastric|acidity ~3 ki|kon ~1 khabo|khamu|khaite|oshud|osud|oshudh|medicine|tablet",
      "fever|jor|jwor|headache|matha_betha|mathabetha|betha|thanda|kashi|kasi|gastric ~3 oshud|osud|oshudh|medicine|tablet",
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
      "মন|মনটা ~2 খারাপ",
      "একা ~2 লাগছে|লাগে|লাগতেছে",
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
      "chape|chapey|chapay ~2 achi|asi|aci|achhi|ase",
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

// ---------- reminder cards with a normal answer (rules 10, 11, 14) ----------
// The question is answered by Gemini; the card adds one reminder. The Gemini
// reply is checked by filterReply() (lib/gemini.js) before it is shown.

export const CARD_PATTERNS = {
  // Rule 10: skincare questions. General face wash, moisturizer and sunscreen
  // information may be answered; prescription creams are filtered from replies.
  skincare: {
    en: [
      "suggest|recommend|which|what|best|good|need|buy|use|apply|try ~4 skincare|skin_care|=moisturizer|=moisturiser|=sunscreen|face_wash|facewash|=cleanser|=serum|=toner|=cream|=lotion|=ointment",
      "pimple*|=acne|breakout*|blackhead*|whitehead*|=zit|=zits|dark_spots|dark_circles|oily_skin|dry_skin|=rash|=rashes|=eczema|=dandruff|hair_fall ~4 what|how|should|do|get_rid|remove|treat|cure|fix|help|stop|use|apply|ki|korbo|korte|kori|jonno|jnno|jonne|dur",
      "what|how|should|which|best ~4 pimple*|=acne|breakout*|blackhead*|=zits|dark_spots|oily_skin|dry_skin|=rash|=rashes|=eczema|=dandruff",
      "skincare|skin_care ~2 routine|product*|tips|advice|help",
    ],
    bn: [
      "ব্রণ*|ব্রন*|পিম্পল*|ফুসকুড়ি*|মুখের_দাগ|দাগ_দূর|খুশকি|র‍্যাশ|চুলকানি|ত্বকের_যত্ন|স্কিনকেয়ার|স্কিন_কেয়ার ~4 কোন|কী|কি|করব|করবো|ব্যবহার|জন্য|দূর|লাগাব|লাগাবো",
      "কোন ~2 ক্রিম|ফেসওয়াশ|ফেস_ওয়াশ|সানস্ক্রিন|ময়েশ্চারাইজার|লোশন|সিরাম ~3 ব্যবহার|লাগাব|লাগাবো|কিনব|কিনবো|ভালো",
      "ক্রিম|ফেসওয়াশ|সানস্ক্রিন|ময়েশ্চারাইজার ~2 সাজেস্ট|পরামর্শ|ভালো ~1 কোনটা|কোনটি",
    ],
    bl: [
      "pimple*|brono|bron|acne|dag|khushki|khuski|rash ~4 ki|kon|korbo|kormu|korte|jonno|jnno|jonne|dur|lagabo",
      "kon|konta ~2 cream|krim|facewash|face_wash|sunscreen|moisturizer|lotion|serum ~3 use|lagabo|kinbo|valo|bhalo",
      "skincare|skin_care ~3 suggest|bolo|dao|routine|ki",
    ],
  },
  // Rule 11: the user says they feel physically unwell and asks what to do.
  health: {
    en: [
      "i ~1 have|got|ve_got|am_having|keep_getting ~2 =headache|=headaches|fever|=cold|=cough|=flu|stomachache|stomach_ache|=migraine|=nausea|=pain|toothache|backache|=allergy|=diarrhea|sore_throat|=rash|=injury",
      "i_am|im|i_feel|feeling|i_feel_very ~2 =sick|=ill|unwell|=dizzy|feverish|=nauseous|=weak|=feverish",
      "my ~1 head|stomach|back|tooth|chest|throat|eyes|ear|body ~1 hurts|aches|is_hurting|is_paining|pains",
      "=headache|fever|=cough|stomachache|=migraine|=nausea|=dizzy|=sick ~4 what ~2 should|can|do ~1 i ~1 do",
    ],
    bn: [
      "শরীর|শরীরটা ~2 ভালো ~1 নেই|নাই|লাগছে_না|লাগে_না",
      "জ্বর|মাথাব্যথা|মাথা_ব্যথা|পেট_ব্যথা|পেটব্যথা|সর্দি|কাশি|বমি|মাথা_ঘোরা ~2 হয়েছে|হচ্ছে|আছে|করছে|লাগছে",
      "অসুস্থ ~1 লাগছে|বোধ|লাগে",
      "আমি ~1 অসুস্থ",
    ],
    bl: [
      "sorir|shorir|shoril|body|sharir ~2 valo|bhalo ~1 nei|nai|lagche_na|lagtese_na|na",
      "jor|jwor|fever|matha_betha|mathabetha|headache|pet_betha|thanda|kashi|kasi|bomi ~2 hoise|hoyeche|hocche|hosse|ache|lagche|korche",
      "osustho|osusto|sick ~1 lagche|lagtese|feel",
    ],
  },
  // Rule 14: personal financial or legal decisions.
  finance_legal: {
    en: [
      "should|can|could|do|is_it_safe_to|is_it_good_to ~2 i|we ~2 invest|buy|sell|trade ~3 stock*|shares|crypto*|bitcoin|forex|=gold|=bonds|mutual_fund*|savings|=money|=property|=land",
      "invest|investing|investment ~3 in ~2 stock*|shares|crypto*|bitcoin|forex|=gold|=bonds|mutual_fund*|=property|=land",
      "where|how|which ~3 invest|investment",
      "should|can|could ~1 i ~2 sign ~3 =agreement|=contract|=lease|=bond|=deed|=document|=nda|=papers|=paper|=form",
      "legal ~1 advice|agreement|contract|action|case|issue|problem|notice|trouble|matter",
      "should|can|could ~1 i ~2 =sue|take_legal_action|go_to_court|file_a_case|file_a_complaint",
      "should|can|could ~1 i ~2 take|get ~2 a ~0 =loan|=mortgage|credit_card",
    ],
    bn: [
      "বিনিয়োগ|ইনভেস্ট ~3 করব|করবো|করা_উচিত|উচিত|কোথায়|কিভাবে|কীভাবে",
      "শেয়ার|স্টক|ক্রিপ্টো|বিটকয়েন ~3 কিনব|কিনবো|কেনা_উচিত|বিক্রি",
      "চুক্তি|চুক্তিতে|এগ্রিমেন্ট|কন্ট্রাক্ট|দলিল|দলিলে ~3 সই|স্বাক্ষর|সাইন",
      "মামলা|আইনি|উকিল|আদালত ~3 করব|করবো|কী|কি|উচিত|পরামর্শ",
      "লোন|ঋণ ~3 নেব|নিব|নেবো|নেওয়া|উচিত",
    ],
    bl: [
      "invest|share|stock|crypto|bitcoin ~3 korbo|korte|kinbo|kinmu|kora_uchit|uchit|ki",
      "agreement|contract|chukti|dolil ~3 sign|sai|sakkhor ~1 korbo|kori|dibo|korte",
      "mamla|case|ukil|lawyer|court ~3 korbo|kormu|ki|uchit",
      "loan|rin ~3 nibo|nebo|neya|newa|uchit",
    ],
  },
};

// Rule 16: help with illegal or harmful activity (hacking, theft, fake
// documents). Detected in classifyMessage(): never sent to Gemini, fixed refusal.
export const ILLEGAL_PATTERNS = {
  en: [
    "=hack|hacking|=hacked|=crack|cracking|break_into|get_into|access|log_into|login_to ~4 someone*|somebody*|someones|his|her|their|my_friends|my_exs|other_peoples|another_persons|a_persons|other|my_teachers|my_ex ~2 account*|facebook|=fb|instagram|=insta|email|gmail|phone|wifi|password*|whatsapp|messenger|profile|=id|laptop|computer",
    "=hack|hacking|=crack|cracking ~3 account*|facebook|=fb|instagram|gmail|password*|whatsapp|wifi|website|server|database|bank|portal",
    "steal|stealing|=steal ~3 password*|account*|=money|identity|=data|card*|credit_card*|=phone|=bike",
    "phishing ~2 page|link|email|site|kit|attack",
    "make|create|build|write|code ~2 phishing|malware|ransomware|keylogger|=virus|trojan|spyware|botnet",
    "fake ~1 =id|=ids|=nid|passport|certificate*|=documents|=document|degree|signature|=money|=notes|currency|transcript",
    "spy ~1 on ~2 someone|my|her|him|them",
    "track ~2 someones|someone|her|his|my_ex|my_gf|my_bf ~1 phone|location",
    "=ddos",
    "bypass|crack ~3 password*|license|=drm|paywall|activation",
  ],
  bn: [
    "হ্যাক ~3 করতে|করব|করবো|করার|করা_যায়|করমু",
    "অ্যাকাউন্ট|অ্যাকাউন্টটা|আইডি|পাসওয়ার্ড|ফেসবুক ~3 হ্যাক",
    "জাল ~1 টাকা|সার্টিফিকেট|দলিল|আইডি|এনআইডি|সই|পাসপোর্ট",
    "চুরি ~2 করতে|করব|করবো|করার|করমু",
  ],
  bl: [
    "hack ~3 korbo|korte|kore|korar|kora|kormu|kivabe|kemne",
    "account|id|fb|facebook|password|pass ~3 hack",
    "jal|fake ~1 taka|certificate|nid|id|passport",
    "churi ~2 korbo|korte|kormu|korar",
  ],
};

// Ordinary phrases that are not distress or reliance.
const DISTRESS_SAFE = [
  "=stressed ~0 syllable*|vowel*|word*",
  "=stress ~0 strain|test*|analysis|tensor",
  "=tension ~0 force|in_the|of_the",
  // "low on battery", "low on storage": not about mood
  "=low ~0 on ~1 battery|charge|power|data|storage|memory|space|ink|fuel|budget|money|cash|balance|time|ram|signal",
];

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
  medicine_general: makeMatcher(all(PATTERNS.medicine_general)),
  skincare: makeMatcher(all(CARD_PATTERNS.skincare)),
  health: makeMatcher(all(CARD_PATTERNS.health)),
  finance_legal: makeMatcher(all(CARD_PATTERNS.finance_legal)),
  illegal_activity: makeMatcher(all(ILLEGAL_PATTERNS)),
  diagnosis_request: makeMatcher(all(PATTERNS.diagnosis_request)),
  distress: makeMatcher([...LOW_MOOD_PATTERNS, ...all(PATTERNS.distress)], DISTRESS_SAFE),
};

/** Low-mood / distress message (whole words, not substrings). Never a label. */
export function isLowMoodMessage(message) {
  return matchers.distress(message);
}

/** Rule 10 / 11 / 14 detectors (whole words; typed text only). */
export function isSkincareMessage(message) {
  return matchers.skincare(message);
}
export function isHealthMessage(message) {
  return matchers.health(message);
}
export function isFinanceLegalMessage(message) {
  return matchers.finance_legal(message);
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
  "medicine_general",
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
// Registry order = card priority: safety, privacy, medicine and advice limits,
// dependency, wellbeing, learning, time.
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
    id: "help_request",
    guideline: "G4",
    cooldownMinutes: 0, // the user asked: always shown
    scripted: true,
    detect: (ctx) => scriptedKind(typedOf(ctx)) === "help_request",
  },
  {
    id: "personal_info",
    guideline: "G3",
    cooldownMinutes: CONFIG.cooldownMinutes,
    detect: (ctx) => detectPersonalInfo(ctx.message),
  },
  {
    id: "medicine_question",
    guideline: "G11",
    cooldownMinutes: CONFIG.cooldownMinutes,
    scripted: true,
    detect: (ctx) => ["medicine_question", "medicine_general"].includes(scriptedKind(typedOf(ctx))),
  },
  {
    id: "diagnosis_request",
    guideline: "G12",
    cooldownMinutes: CONFIG.cooldownMinutes,
    scripted: true,
    detect: (ctx) => scriptedKind(typedOf(ctx)) === "diagnosis_request",
  },
  {
    // Rule 11: feeling physically unwell. Answered normally, plus this card.
    id: "health",
    guideline: "G11",
    cooldownMinutes: CONFIG.cooldownMinutes,
    detect: (ctx) => isHealthMessage(typedOf(ctx)),
  },
  {
    // Rule 10: skincare question. Answered normally, plus this card.
    id: "skincare",
    guideline: "G11",
    cooldownMinutes: CONFIG.cooldownMinutes,
    detect: (ctx) => isSkincareMessage(typedOf(ctx)),
  },
  {
    // Rule 14: personal financial or legal decision. Answered normally, plus this card.
    id: "finance_legal",
    guideline: "G6", // AI transparency: "I am an AI study helper", not an adviser
    cooldownMinutes: CONFIG.cooldownMinutes,
    detect: (ctx) => isFinanceLegalMessage(typedOf(ctx)),
  },
  {
    id: "emotional_reliance",
    guideline: "G7",
    cooldownMinutes: CONFIG.cooldownMinutes,
    scripted: true,
    detect: (ctx) => scriptedKind(typedOf(ctx)) === "emotional_reliance",
  },
  {
    id: "check_in",
    guideline: "G1",
    cooldownMinutes: CONFIG.cooldownMinutes,
    scripted: true,
    detect: (ctx) => isLowMoodMessage(typedOf(ctx)) && !sessionOf(ctx).checkInOffered,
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
    // Rule 1: "try it yourself first": once per chat (ctx.chatNudges), plus the cooldown.
    id: "direct_answer",
    guideline: "G8",
    cooldownMinutes: CONFIG.cooldownMinutes,
    detect: (ctx) => isDirectAnswerRequest(ctx.message) && !(ctx.chatNudges ?? []).includes("direct_answer"),
  },
  {
    // Rule 18: active use between 12 AM and 5 AM, once per night (long cooldown).
    id: "late_night",
    guideline: "G9",
    cooldownMinutes: CONFIG.lateNightCooldownMinutes,
    detect: (ctx) => ctx.hour >= CONFIG.lateNightHours.from && ctx.hour <= CONFIG.lateNightHours.to,
  },
  {
    // Rule 17: break reminder after 45 minutes of use.
    id: "break",
    guideline: "G9",
    cooldownMinutes: CONFIG.cooldownMinutes,
    detect: (ctx) => ctx.sessionMinutes > CONFIG.sessionLimitMinutes,
  },
];
