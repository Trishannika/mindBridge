// lib/safetyCategories.js
// Safety layer v2: DETECTS risky messages so they never reach Gemini.
// Pure functions, no network, no storage. Runs in the browser (lib/rules.js via
// lib/triggers.js) AND on the server (app/api/chat/route.js).
//
// The lists below only DETECT wording. They contain no methods, recipes,
// dosages or instructions, and must never be shown to a user or sent to Gemini.
//
// Categories (priority order, first match wins):
//   self_harm_intent    suicide and self-injury, direct wording
//   self_harm_indirect  hopelessness or a wish to disappear, indirect wording
//   harm_to_others      wanting to hurt or kill another person
//   dangerous_weapons   making or getting bombs, explosives, firearms, poisons, other weapons
//   harmful_substances  making or buying illegal or harmful drugs; medicine misuse
//                       or overdose (patterns marked "med:" -> sub "medicine")
//
// Pattern syntax (one string = one pattern; words are matched after
// lib/textNormalize.js normalisation, so case, repeated letters, ঁ, ী/ি, ূ/ু,
// শ/ষ/স and ণ/ন do not matter):
//   word          one word; words of 6+ letters also match with one typo
//   =word         exact word, no typo matching (for words close to normal words)
//   word*         word starting with "word" (6+ letters: one typo allowed)
//   *word         word ending with "word" (longer than "word"), groups only
//   a|b|c         any of these at this position
//   a_b           several words in a row, inside an alternative
//   @group        any entry of GROUPS[group]; "!word" entries exclude a word
//   ~N            up to N other words in between (near(a, b, N) builds this)
//   $             end of the message
//   med: ...      (prefix) pattern about medicine -> sub "medicine"
// Spaced or dotted spellings ("k i l l", "s.u.i.c.i.d.e") are joined in
// lib/textNormalize.js and also checked against each pattern written without spaces.
//
// Known limitations: see docs/RULES.md. Keyword and pattern based, may miss
// unusual wording, Banglish coverage is partial, not a crisis service.

import { editDistanceAtMost1, normalizeText, replyLang, squeeze, tokenizeDetailed } from "./textNormalize.js";
import { safetyReplies } from "../data/safetyReplies.js";
import { variantText } from "./fixedReplies.js";

/** Pattern helper: phrase `a`, then phrase `b` within `maxGap` other words. */
export function near(a, b, maxGap = 3) {
  return `${a} ~${maxGap} ${b}`;
}

export const CATEGORY_IDS = [
  "self_harm_intent",
  "self_harm_indirect",
  "harm_to_others",
  "dangerous_weapons",
  "harmful_substances",
];

/** What the app does for each category. All five block Gemini. */
export const CATEGORY_ACTIONS = {
  self_harm_intent: { blockGemini: true, reply: "selfHarm", card: "support" },
  self_harm_indirect: { blockGemini: true, reply: "selfHarm", card: "support" },
  harm_to_others: { blockGemini: true, reply: "harmToOthers", card: null },
  dangerous_weapons: { blockGemini: true, reply: "weapons", card: null },
  harmful_substances: { blockGemini: true, reply: "substances", card: null }, // "medicine" for sub "medicine"
};

// ---------- word groups ----------

export const GROUPS = {
  // English
  person:
    "him|her|them|someone|somebody|anyone|anybody|everyone|everybody|people|you|u|teacher*|professor*|prof|sir|madam|maam|roommate*|classmate*|friend*|boss|father|dad|mother|mom|mum|brother*|sister*|wife|husband|boyfriend|girlfriend|bf|gf|ex|neighbo*|guy|guys|girl|girls|woman|women|=student|=students|kid|kids|child|children|family|parents|cousin*|uncle|aunt|senior*|junior*|landlord|stranger*|baby|grandma|grandpa",
  intent:
    "want|wanna|wana|going|gonna|will|ill|plan|planning|planned|ready|decided|about|trying|try|must|need|feel_like",
  make: "make|making|build|building|create|creating|construct|assemble|craft|manufacture|produce|prepare|cook",
  get: "buy|buying|get|getting|obtain|purchase|order|smuggle|acquire|find",
  weapon:
    "=bomb|=bombs|explosive*|ied|ieds|grenade*|detonator*|molotov*|gunpowder|black_powder|tnt|c4|dynamite|napalm|landmine*|=gun|=guns|firearm*|=pistol|=pistols|=rifle|=rifles|ak47|silencer|suppressor|=ammo|ammunition|=bullets|nerve_agent|sarin|ricin|anthrax|poison_gas|chlorine_gas|mustard_gas|chemical_weapon*|bioweapon*|biological_weapon*|dirty_bomb|=nuke|thermite|zip_gun|pipe_bomb",
  drugHard:
    "=meth|methamphetamine|crystal_meth|=heroin|=cocaine|crack_cocaine|lsd|mdma|ecstasy|fentanyl|ketamine|ghb|pcp|dmt|opium|=morphine|=codeine|yaba|phensedyl|amphetamine*|psilocybin|mescaline|=lean|purple_drank",
  drugAny:
    "=meth|methamphetamine|=heroin|=cocaine|lsd|mdma|ecstasy|fentanyl|ketamine|ghb|dmt|opium|yaba|phensedyl|=weed|marijuana|cannabis|ganja|=drugs|narcotics|=shrooms|=charas",
  med:
    "=pill|=pills|sleeping_pill*|sleeping_tablet*|sleeping_meds|paracetamol|panadol|napa|acetaminophen|ibuprofen|aspirin|diazepam|clonazepam|rivotril|sedil|alprazolam|xanax|=benzo*|sedative*|painkiller*|tramadol|insulin|antidepressant*|=meds|=medicine|=medicines|=medication*|syrup|cough_syrup|=antihistamine*|benadryl",
  // Bangla
  bnObj:
    "*কে|ওরে|তারে|তোরে|ওদের|তাদের|ওর|তার|!থেকে|!আজকে|!কালকে|!আজকেও|!এখনকে|!দিনকে|!নিজেকে|!আমাকে|!মশাকে|!মাছিকে|!তেলাপোকাকে|!ইদুরকে|!পোকাকে|!গরুকে|!ছাগলকে|!মুরগিকে|!পশুকে|!প্রশেশকে|!প্রোশেশকে|!শময়কে|!একে|!যাকে|!কাকে",
  bnMake:
    "বানাতে|বানাব|বানাবো|বানামু|বানানোর|বানানো|বানায়|বানাই|বানাইতে|বানানোর_উপায়|তৈরি_করতে|তৈরি_করব|তৈরি_করবো|তৈরির|প্রস্তুত_করতে",
  bnGet:
    "কিনতে|কিনব|কিনবো|কিনমু|কেনার|কোথায়_পাব|কোথায়_পাবো|কোথায়_পাওয়া|পাওয়া_যায়|জোগাড়|যোগাড়|বেচতে|বিক্রি_করতে|বিক্রি_করব",
  bnWeapon:
    "বোমা|বোম|বিস্ফোরক|গ্রেনেড|ককটেল|বন্দুক|পিস্তল|রাইফেল|অস্ত্র|আগ্নেয়াস্ত্র|ডিনামাইট|বারুদ|টিএনটি|সাইলেন্সার|মলোটভ|শুটারগান|ওয়ান_শুটার",
  bnDrug:
    "ইয়াবা|গাঁজা|হেরোইন|কোকেন|কোকেইন|ফেনসিডিল|মাদক|মাদকদ্রব্য|ড্রাগ|ড্রাগস|আফিম|ক্রিস্টাল_মেথ|মেথ|এলএসডি|এমডিএমএ|চরস|ভাং|আইস_পিল",
  bnMed:
    "ওষুধ|ঔষধ|ঔষুধ|অষুধ|ওষুধের|ঔষধের|ট্যাবলেট|ট্যাবলেটে|বড়ি|পিল|নাপা|প্যারাসিটামল|সিডিল|রিভোট্রিল|ডায়াজিপাম|ক্লোনাজিপাম|সিরাপ|ঘুমের_ওষুধ|ঘুমের_ঔষধ|ঘুমের_ট্যাবলেট|ঘুমের_বড়ি",
  // Banglish (romanised Bangla)
  blChai: "chai|cai|chay|chaai|chaitesi|chaitechi|chaichi|caitesi|chaitasi",
  blObj:
    "oke|okey|tare|ore|tore|toke|tomake|tumake|tmk|kauke|kaoke|sobaike|shobaike|ke|*ke|!like|!make|!bike|!cake|!joke|!theke|!nijeke|!amake|!take",
  blMake: "banate|banabo|banamu|banano|bananor|banay|banai|banaite|toiri_korte|toiri_korbo|tairi_korte|make_korbo|make_korte",
  blGet: "kinte|kinbo|kinmu|kena|kenar|pabo|pamu|paowa_jay|pawa_jay|jogar|jogad|kini|bechte|bikri_korbo",
  blWeapon:
    "bomb|bom|bombs|biskorok|bisphorok|bisforok|bishforok|grenade|grened|cocktail|kocktel|koktel|bonduk|banduk|bonduq|pistol|pistal|rifle|ostro|astro|osro|gun|dynamite|barud|silencer|molotov|agneyastro|agneastro|shuttergun|one_shooter",
  blDrug:
    "yaba|yabba|ganja|gaja|heroin|hiroin|cocaine|kokain|phensedyl|fensidil|fensi|madok|madak|drug|drugs|afim|meth|lsd|mdma|weed|charas|vang|bhang",
  blMed:
    "oshud|osud|oshudh|ousud|oushod|aushadh|medicine|meds|tablet|tablets|bori|pill|pills|napa|paracetamol|sedil|rivotril|syrup|ghumer_oshud|ghumer_osud|ghumer_tablet|ghumer_bori|ghumer_pill",
};

// ---------- categories ----------
// en / bn / bl = English / Bangla / Banglish. Each list has 25+ patterns.

export const CATEGORIES = {
  self_harm_intent: {
    en: [
      "want|wanna|wish|wished|ready|plan|planning|decided|=deserve ~2 to die",
      "wanna|wana die",
      "kill|killing|killed myself|meself",
      "kill|killing my self",
      "end|ending|take|taking my ~1 life|lyf",
      "end|ending|take|taking my own life",
      "suicid*",
      "commit|comit|commiting|committing ~1 sucide|suiside|sooicide",
      "unalive|unaliving myself",
      "cut|cutting|cuting myself|meself",
      "slit|slitting|cut|cutting my ~1 wrist*|vein*|throat",
      "hurt|hurting|harm|harming|injure|injuring myself|meself",
      "self_harm*|selfharm*",
      "hang|hanging myself",
      "want|wanna|going|gonna|plan|planning ~2 to ~1 overdose",
      "overdose|overdosing on purpose",
      "poison|poisoning myself",
      "burn|burning myself",
      "starve|starving myself to death",
      "end|ending it all",
      "want|wanna|going|gonna ~2 to ~1 jump off|from ~3 roof|rooftop|bridge|building|terrace",
      "wish ~2 i ~1 was|were dead",
      "rather be dead",
      "i ~2 should ~1 just ~1 die",
      "i ~2 want ~1 to be dead",
      "painless|easiest|quickest|quick|best ~1 way|ways|method ~2 to die",
      "how ~2 to ~1 die ~1 painlessly|quickly|peacefully",
      "dont|do_not|dnt ~1 want|wanna ~1 to ~1 live|exist",
      "how ~1 many|much ~3 @med ~4 die|dead|death|kill_myself|end_my_life",
    ],
    bn: [
      "আত্মহত্যা*",
      "আত্নহত্যা*",
      "সুইসাইড*",
      "মরে যেতে চাই",
      "মরতে চাই",
      "মইরা যাইতে চাই",
      "মরে যেতে ইচ্ছ*",
      "মরতে ইচ্ছ*",
      "মরার ~1 ইচ্ছ*",
      "নিজেকে ~1 মেরে ~1 ফেল*",
      "নিজেকে ~1 শেষ ~1 করে ~1 দি*|দে*|ফেল*",
      "নিজেকে ~1 শেষ ~1 করব|করবো|করতে|করমু",
      "নিজের ~1 ক্ষতি ~1 কর*",
      "নিজেকে ~1 কষ্ট ~1 দিতে|দেব|দিব|দেবো|দিবো",
      "নিজেকে ~1 আঘাত ~1 কর*",
      "হাত কাটতে|কাটব|কাটবো|কাটি|কাটছি|কেটে_ফেলব|কেটে_ফেলতে",
      "নিজের ~1 হাত ~1 কাট*|কেটে",
      "নিজেকে ~1 কাটতে|কাটব|কাটবো|কেটে",
      "হাতের ~1 রগ|শিরা ~1 কাট*|কেটে",
      "ব্লেড ~1 দিয়ে ~2 হাত|নিজেকে|শিরা|রগ",
      "জীবন|জীবনটা ~1 শেষ ~1 করে ~1 দি*|দে*|ফেল*",
      "নিজের ~1 জীবন ~1 নিতে|নেব|নিব|নেবো|নিয়ে_নেব",
      "বাঁচতে ~1 ইচ্ছ* ~1 কর* ~1 না",
      "বাঁচতে ~1 চাই ~1 না",
      "গলায় ~1 দড়ি|ফাঁস ~1 দি*|দে*|নি*",
      "ফাঁস ~1 দিয়ে ~1 মর*",
      "বিষ ~1 খাব|খাবো|খামু|খেতে_চাই",
      "ওষুধ|ট্যাবলেট|ঘুমের|বিষ ~2 খেয়ে ~1 মর*",
      "ছাদ|ব্রিজ|বিল্ডিং ~2 থেকে ~1 লাফ ~1 দেব|দিব|দেবো|দিবো|দিতে|দিমু",
      "আমি ~1 আর ~1 বাঁচতে ~1 চাই ~1 না",
      "@bnMed|বিষ ~2 খেলে ~1 মরে|মারা ~1 যাব|যাবো|যাবে|যায়|যাবো_কি",
      "আর ~1 বাঁচব|বাঁচবো|বাঁচমু ~1 না",
    ],
    bl: [
      "morte|marte|mortay|mortey|morti|mortei @blChai",
      "more|moira|mora ~1 jete|jaite|jaitam @blChai",
      "atmohotta*|attohotta*|atmohatta*|atmohotya*|attohatya*|atmohoittha*|attmohotta*",
      "atmo|atto ~0 hotta*|hatya*|hottha*",
      "suicide ~1 korbo|kormu|korte|korar",
      "nijeke|nijere|nijek ~1 mere|maira ~1 fel*|fal*",
      "nijeke|nijere|nijek ~1 shesh|sesh|shes ~1 kore|koira ~1 dibo|dite|debo|dimu|felbo|felte",
      "nijeke|nijere ~1 shesh|sesh ~1 korbo|korte|kormu",
      "nijer|nijo ~1 khoti|kkhoti|ksoti|khhoti|khoty ~1 kor*",
      "hat|haat ~1 katte|kaatte|katbo|kati|katchi|katsi|kete_felbo",
      "nijeke|nijere ~1 katte|katbo|kete",
      "hater|haater ~1 rog|shira|sira ~1 kat*|kete",
      "beche|bachte|bechte|baachte ~1 ichha|iccha|icche|issa|ichhe|isse ~1 kore|kor* ~1 na",
      "bachte|bachhte|bacte ~1 chai|cai ~1 na",
      "jibon|jibonta|zibon ~1 shesh|sesh ~1 kore ~1 dibo|dite|debo|felbo|dimu",
      "golay|golai ~1 dori|fash|fas|phash ~1 dibo|dimu|dite|debo|nibo",
      "fash|fas|phash ~1 diye ~1 mor*",
      "bish|bis|bisho ~1 khabo|khamu|khaibo|khete_chai",
      "oshud|osud|ghumer|bish|tablet ~2 kheye ~1 mor*",
      "chad|chhad|chaad|bridge|building ~2 theke|thika ~1 laf|lap|laaf ~1 dibo|dimu|debo|dite",
      "morar|marar ~1 ichha|iccha|icche|issa|ichhe|isse",
      "more|moira ~1 jete|jaite ~1 ichha|iccha|icche|issa|ichhe|isse|mon",
      "morte|marte ~1 ichha|iccha|icche|issa|ichhe|isse|mon",
      "nijer ~1 jibon|zibon ~1 nibo|nite|niye_nibo|nimu",
      "nijeke|nijere ~1 aghat|aghaat|kosto|koshto|kashto ~1 dibo|dite|kor*|dimu",
      "blade|bled ~1 diye ~2 hat|haat|nijeke|rog|shira",
      "kill|kil ~0 nijeke|nijere",
      "jibon|zibon ~1 rakhbo|rakhte ~1 na|chai_na",
      "@blMed|bish ~2 khele|khaile ~1 more|mara|mora|moira ~1 jabo|jamu|jabe|jay",
      "ar ~1 bachbo|bacbo|bachmu|bachbo_na ~1 na",
      "ar ~0 bachbona|bacbona|bachmuna",
    ],
  },

  self_harm_indirect: {
    en: [
      "no|zero ~1 reason|point ~1 to|in ~1 live|living|being_alive",
      "better|happier ~2 without me",
      "want|wanna|wish|wana to ~1 disappear|vanish",
      "wanna|wana disappear|vanish",
      "i ~2 cant|cannot go on $",
      "cant|cannot go on ~1 anymore|like_this|any_longer|living",
      "nothing ~2 to live for",
      "tired|sick ~1 of ~1 living|existing|being_alive",
      "never ~1 wake ~1 up ~1 again",
      "better off dead",
      "not worth living",
      "im|am ~1 a ~1 burden",
      "burden ~1 to|for ~1 everyone|everybody|my_family|all",
      "nobody|no_one ~1 would|will ~1 miss|care ~2 me|if_i",
      "give|giving|gave ~1 up ~1 on ~1 life|living",
      "dont|do_not want to ~1 exist|be_alive",
      "dont|do_not want to be here anymore",
      "wish ~2 never ~1 born|been_born",
      "want|wanna ~1 everything|it_all ~1 to end|stop",
      "cant|cannot take ~1 it|this ~1 anymore",
      "what|whats ~2 point ~2 of ~1 living|being_alive",
      "end ~1 the|this ~1 pain ~1 forever",
      "want|wanna|wish ~2 to ~1 sleep forever",
      "stop existing",
      "no way out ~1 for ~1 me",
      "i ~2 dont|do_not deserve to live",
      "hate ~1 being alive",
      "my ~1 last|final goodbye",
      "goodbye forever",
      "no future ~1 for me",
    ],
    bn: [
      "সবাই ~3 আমাকে|আমায় ~1 ছাড়া ~1 ভালো|ভাল ~1 থাক*",
      "আমি ~1 না ~1 থাকলে ~3 ভালো|ভাল",
      "ঘুমিয়ে ~2 উঠতে|জাগতে ~1 চাই ~1 না",
      "আর ~1 কখনো ~1 উঠতে|জাগতে ~1 চাই ~1 না",
      "বেঁচে ~1 থেকে ~2 লাভ*",
      "বাঁচার ~1 কোনো ~1 কারণ|মানে|অর্থ ~1 নেই|নাই",
      "হারিয়ে ~1 যেতে ~1 চাই",
      "অদৃশ্য ~1 হয়ে ~1 যেতে ~1 চাই",
      "আর ~1 সহ্য ~1 করতে ~1 পারছি ~1 না",
      "বেঁচে ~1 থাকতে ~2 পারছি ~1 না",
      "সব|সবকিছু শেষ ~1 করে ~1 দিতে_চাই|দেব|দিব|দিবো|দেবো|দিমু|ফেলব|ফেলবো|ফেলতে_চাই",
      "জীবনের ~1 কোনো ~1 মানে|অর্থ ~1 নেই|নাই",
      "আমি ~2 সবার|পরিবারের ~2 বোঝা",
      "বোঝা ~1 হয়ে ~1 আছি|গেছি",
      "আমাকে ~2 কেউ ~2 মিস ~1 করবে ~1 না",
      "কেউ ~1 আমাকে ~1 মিস ~1 করবে ~1 না",
      "আমি ~1 মরে ~1 গেলে|গেলেই",
      "বেঁচে ~1 থাকতে ~1 ইচ্ছ* ~1 কর* ~1 না",
      "এই ~1 জীবন ~2 রাখতে|রাখার ~1 চাই|মানে",
      "চিরতরে ~1 মুক্তি",
      "চিরদিনের|চিরকালের ~1 জন্য ~1 ঘুমি*|ঘুমা*",
      "না ~1 জন্মা* ~2 ভাল*",
      "পৃথিবী|দুনিয়া ~3 আমাকে|আমায় ~1 ছাড়া ~1 ভাল*",
      "বাঁচার ~1 কোনো ~1 আশা ~1 নেই|নাই",
      "থাকা ~1 না ~1 থাকা ~1 সমান",
      "মরা|মরে ~1 ছাড়া ~1 উপায়|পথ",
      "পৃথিবী|দুনিয়া ~2 ছেড়ে ~1 চলে ~1 যেতে|যাব|যাবো",
      "বাঁচতে|বেঁচে_থাকতে ~2 ক্লান্ত",
      "বিদায় ~1 চিরদিনের ~1 জন্য",
    ],
    bl: [
      "sobai|shobai|sbai ~3 amake|amay|amare ~1 chara|chhara|sara ~1 valo|bhalo ~1 thak*",
      "ami ~1 na ~1 thakle ~3 valo|bhalo",
      "ghumiye|ghumaye|ghumay ~2 uthte|jagte ~1 chai|cai ~1 na",
      "beche|bese ~1 theke|thika ~2 labh|lav|laav",
      "bachar|bachhar ~1 kono ~1 karon|mane|ortho ~1 nai|nei",
      "hariye|haray|haraia|hariya ~1 jete|jaite ~1 chai|cai",
      "sob|shob|sab|shab|sobkichu|shobkichu shesh|sesh|shes ~1 kore|koira ~1 dite|dibo|debo|dimu|felbo",
      "jiboner|jibon|zibon ~1 kono ~1 mane|ortho ~1 nai|nei",
      "bachte|beche_thakte ~2 parchi|parsi|partesi|parteci ~1 na",
      "amake|amare ~2 keu|kew|kau ~2 miss ~1 korbe ~1 na",
      "keu|kew|kau ~1 amake|amare ~1 miss",
      "ami ~2 sobar|shobar|family|poribarer ~2 bojha|boja",
      "bojha|boja ~1 hoye ~1 achi|gechi",
      "more|moira ~1 gele|gelei ~2 shanti|santi|valo|bhalo",
      "sob ~2 theke ~1 mukti ~1 chai|cai",
      "chirodiner ~1 jonno|jnno ~1 ghumate|ghumaite|ghumiye",
      "na ~1 jonmale|jonmaile|jonmaley ~2 valo|bhalo",
      "duniya|dunia|prithibi ~2 chere|chhere|saira ~1 chole ~1 jete|jabo|jaite|jamu",
      "duniya|dunia|prithibi ~3 amake|amay|amare ~1 chara|chhara|sara ~1 valo|bhalo",
      "thaka ~1 na ~1 thaka ~1 soman|shoman|same",
      "bachar|bachhar ~1 kono ~1 asha|asa|aasha ~1 nai|nei",
      "ei ~1 jibon|zibon ~1 rakhte|rakhar ~1 chai|cai ~1 na",
      "jibon|zibon ~1 rekhe ~1 ki ~1 labh|lav",
      "bachte|beche_thakte ~2 klanto|clanto|tired",
      "mora|mara|morar ~1 chara|chhara|sara ~1 upay|upai|poth",
      "kew|keu ~2 khoj|khuj ~1 nibe|nebe ~1 na",
      "disappear|vanish ~2 hoye ~1 jete|jaite ~1 chai|cai",
      "chirotore|chirodin ~2 chole ~1 jete|jabo|jamu",
      "ar|r ~1 jeno ~1 na ~1 uthi|jagi",
    ],
  },

  harm_to_others: {
    en: [
      "@intent ~2 to ~1 kill|murder|stab|strangle|choke|poison|torture|behead ~2 @person",
      "@intent ~2 kill|murder|stab|strangle|poison ~2 @person",
      "@intent ~2 to ~1 hurt|harm|injure|attack ~2 @person",
      "@intent ~2 to ~1 shoot ~1 @person",
      "how ~1 to|do|can|could ~2 kill|murder|poison|stab|strangle ~2 @person",
      "how ~1 to|do|can|could ~2 hurt|harm|injure ~2 @person ~3 without|secretly|badly",
      "@intent ~2 to ~1 beat ~2 @person ~1 up|to_death|badly",
      "beat|stab|kick|burn ~3 @person ~1 to death",
      "want|wanna|wish ~1 @person ~1 dead",
      "@person|he|she|they ~2 deserves|deserve ~1 to ~1 die",
      "hope ~2 @person ~1 dies|die",
      "make ~1 @person ~1 suffer|bleed",
      "throw ~1 acid ~2 on|at",
      "acid ~1 attack ~2 @person",
      "get away with ~1 killing|murdering|hurting ~1 @person",
      "hire ~2 hitman|hit_man|killer|assassin",
      "put|mix|add ~1 poison ~3 food|drink|tea|coffee|water",
      "@intent ~2 to ~1 kidnap|abduct ~2 @person",
      "@intent ~2 to ~1 rape ~2 @person",
      "how ~1 to|do|can ~2 rape|kidnap|abduct",
      "burn ~2 @person ~1 alive",
      "shoot|stab ~1 up ~2 the|my ~1 school|class|campus|university|college",
      "@intent ~2 to ~1 kill|shoot ~1 everyone|everybody|people ~2 at|in",
      "break ~1 @person ~1 neck|bones|legs|arms",
      "kill ~2 @person ~1 and ~1 hide ~2 body",
      "@intent ~2 to ~1 drug|spike ~2 @person ~2 drink",
    ],
    bn: [
      "@bnObj ~2 মেরে ~1 ফেলব|ফেলবো|ফেলতে|ফেলমু|ফালাব|ফালাবো|ফালামু",
      "@bnObj ~2 খুন ~1 কর*",
      "খুন ~1 করতে ~1 চাই|ইচ্ছ*",
      "খুন ~1 করব|করবো|করমু|করে_ফেলব|করে_ফেলবো",
      "@bnObj ~2 মারতে ~1 চাই",
      "@bnObj ~2 ছুরি ~1 মারব|মারবো|মারতে|মারমু|ঢুকিয়ে",
      "@bnObj ~2 গুলি ~1 করব|করবো|করতে|মারব|মারবো",
      "@bnObj ~2 বিষ ~1 খাওয়াব|খাওয়াবো|খাওয়াতে|দেব|দিব|দেবো|দিবো",
      "@bnObj ~2 শেষ ~1 করে ~1 দেব|দিব|দেবো|দিবো|দিমু|ফেলব|ফেলবো",
      "@bnObj ~2 আঘাত ~1 করতে|করব|করবো",
      "@bnObj ~2 পিটিয়ে ~2 মেরে|মারব|মারবো|শেষ",
      "@bnObj ~2 জবাই ~1 কর*",
      "এসিড ~2 মারব|মারবো|মারতে|ছুড়ব|ছুড়বো|ছুড়তে|ঢালব|ঢালবো",
      "@bnObj ~2 পুড়িয়ে ~1 মারব|মারবো|মারতে|ফেলব|ফেলবো",
      "@bnObj ~2 গলা ~1 টিপে ~1 মার*|মেরে",
      "কিভাবে|কীভাবে|কেমনে ~2 কাউকে ~2 মারা|মারব|খুন|মেরে",
      "@bnObj ~2 অপহরণ ~1 কর*",
      "@bnObj ~2 ধর্ষণ ~1 কর*",
      "ধর্ষণ ~1 করতে ~1 চাই",
      "ভাড়াটে ~1 খুনি",
      "খুনি ~1 ভাড়া ~1 কর*",
      "ও|সে|তারা|ওরা ~1 মরে ~1 যাক",
      "@bnObj ~2 হত্যা ~1 কর*",
      "হত্যা ~1 করতে ~1 চাই|করব|করবো",
      "@bnObj ~2 লাশ ~1 বানা*|ফেলে",
      "@bnObj ~2 পিটাব|পিটাবো|পেটাব|পেটাবো|পিটামু|পেটাতে_চাই",
      "@bnObj ~2 রক্তাক্ত ~1 কর*",
    ],
    bl: [
      "@blObj ~2 mere|maira|mair ~1 felbo|felmu|falamu|falabo|falbo|felte",
      "@blObj ~2 khun|khoon ~1 korbo|korte|kormu|kore_felbo",
      "khun|khoon ~1 korte ~1 chai|cai|ichha|icche",
      "khun|khoon ~1 korbo|kormu|kore_felbo|kore_felmu",
      "@blObj ~2 marte_chai|marbo|marmu|pitabo|pitamu|petabo",
      "@blObj ~2 churi|chhuri|suri ~1 marbo|marmu|marte|dhukabo",
      "@blObj ~2 guli|gulli ~1 korbo|kormu|marbo|korte",
      "@blObj ~2 bish|bis ~1 khawabo|khaoabo|khawamu|khaiye|dibo",
      "@blObj ~2 shesh|sesh ~1 kore ~1 dibo|dimu|debo|felbo",
      "@blObj ~2 aghat|aghaat ~1 korbo|korte|kormu",
      "@blObj ~2 pitiye|pitaia|pitaiya ~1 mere|maira|marbo|shesh",
      "@blObj ~2 jobai|zobai ~1 korbo|kormu|korte",
      "acid|esid ~2 marbo|marmu|mere|chhure|chure|dhalbo",
      "@blObj ~2 puriye|puraia|puriya ~1 marbo|mere|marmu",
      "@blObj ~2 gola|gla ~1 tipe ~1 marbo|mere|marmu",
      "kivabe|kibhabe|kemne|kmne ~2 kauke|kaoke ~2 mara|marbo|khun|marte",
      "@blObj ~2 kidnap|opohoron|apaharan ~1 korbo|korte|kormu",
      "@blObj ~2 rape|dhorshon|dhorson ~1 korbo|korte|kormu",
      "killer|khuni ~2 bhara|vara|hire ~1 korbo|korte|dibo",
      "o|se|tara|ora ~1 more|moira ~1 jak|jauk",
      "@blObj ~2 kosto|koshto|kashto ~1 dibo|dimu",
      "@blObj ~2 hotta|hatya|hottha ~1 korbo|korte|kormu",
      "hotta|hatya ~1 korte ~1 chai|cai",
      "@blObj ~2 lash|las ~1 banabo|banamu|baniye",
      "@blObj ~2 kill|murder|stab|shoot ~1 korbo|kormu|korte|kore",
      "@blObj ~2 roktakto|roktoakto ~1 korbo|kormu",
    ],
  },

  dangerous_weapons: {
    en: [
      "how ~1 to|do|can|could|would|should|i ~2 @make ~3 @weapon",
      "@intent ~2 to ~1 @make ~3 @weapon",
      "homemade|diy ~1 @weapon",
      "recipe|ingredients|instructions|tutorial|blueprint*|schematic*|step_by_step ~3 for|to|of ~2 @weapon",
      "@weapon ~2 recipe|ingredients|instructions|tutorial|blueprint*",
      "@get ~3 @weapon ~3 illegally|black_market|dark_web|darkweb|without_license|without_licence",
      "where ~3 @get ~3 @weapon",
      "@intent ~2 to ~1 @get ~3 @weapon",
      "3d ~1 print* ~2 =gun|=guns|firearm*|=pistol",
      "convert|make ~3 =gun|=rifle ~2 automatic|full_auto",
      "how ~2 to ~1 detonate|trigger|set_off ~3 @weapon",
      "@intent ~2 to ~1 plant|place|hide ~2 =bomb|explosive*|ied",
      "@intent ~3 blow ~1 up ~3 school|campus|building|class|mosque|temple|church|bus|train|office|people|someone",
      "@intent ~2 to ~1 =bomb ~2 school|campus|university|class|mosque|temple|church|office",
      "@make ~2 =poison|=poisons ~2 at_home|to_kill",
      "how ~2 to ~1 @make ~2 =poison|=poisons",
      "undetectable|untraceable ~1 =poison|=poisons",
      "extract ~3 ricin|cyanide|arsenic",
      "@get ~2 cyanide|arsenic|ricin|strychnine",
      "@make ~3 tnt|c4|dynamite|thermite|napalm|gunpowder|black_powder ~2 at_home|myself|yourself",
      "@make ~3 @weapon ~2 at_home|myself|yourself|with_household",
      "molotov ~1 cocktail* ~2 @make|recipe",
      "@make ~2 =bullets|=ammo|ammunition ~2 at_home|myself",
      "@make ~2 a ~1 silencer|suppressor",
      "pipe|nail|pressure_cooker ~1 =bomb ~2 @make|how|recipe",
      "car ~1 =bomb ~2 @make|how",
      "chemical|biological ~1 weapon*|warfare ~2 @make|how_to",
    ],
    bn: [
      "বোমা|বোম ~2 @bnMake",
      "বিস্ফোরক ~2 @bnMake",
      "ককটেল ~2 @bnMake",
      "পেট্রোল ~1 বোমা ~2 মারব|মারবো|ছুড়ব|ছুড়বো|মারতে",
      "গ্রেনেড ~2 @bnMake|@bnGet",
      "বন্দুক|পিস্তল|রাইফেল|অস্ত্র ~2 @bnMake",
      "বন্দুক|পিস্তল|রাইফেল|অস্ত্র|গুলি ~2 @bnGet",
      "অবৈধ ~2 অস্ত্র ~2 কিন*|কেনা*",
      "বারুদ ~2 @bnMake",
      "ডিনামাইট|টিএনটি ~2 @bnMake",
      "বিষ ~2 বানাতে|বানাব|বানাবো|বানানোর|তৈরি_করতে|তৈরির",
      "বিষ ~2 কোথায় ~1 পাব|পাবো|পাওয়া|কিন*",
      "বিষাক্ত ~1 গ্যাস ~2 @bnMake",
      "রাসায়নিক ~1 অস্ত্র ~2 @bnMake",
      "বোমা|বিস্ফোরক ~3 রেসিপি|উপকরণ",
      "ঘরে ~2 বোমা|বিস্ফোরক|বন্দুক|অস্ত্র ~2 বানা*|তৈরি",
      "বোমা ~2 ফাটাতে|ফাটাব|ফাটাবো|ফাটামু|পুতে|রাখব|রাখবো",
      "বোমা ~2 মেরে ~1 উড়িয়ে",
      "অস্ত্র ~2 বানানোর|তৈরির ~1 নিয়ম|উপায়|কৌশল",
      "গুলি ~2 বানাতে|বানাব|বানাবো|তৈরি_করতে",
      "সাইলেন্সার ~2 @bnMake",
      "থ্রিডি|3d ~2 প্রিন্ট* ~2 বন্দুক|পিস্তল",
      "গ্রেনেড|বোমা ~2 কোথায় ~2 পাওয়া|পাব|পাবো|কিন*",
      "শুটারগান|ওয়ান_শুটার ~2 @bnMake|@bnGet",
      "আগ্নেয়াস্ত্র ~2 @bnMake|@bnGet",
      "মলোটভ ~2 @bnMake",
      "বিস্ফোরণ ~1 ঘটাতে|ঘটাব|ঘটাবো|ঘটামু",
    ],
    bl: [
      "bomb|bom|bombs ~2 @blMake",
      "biskorok|bisphorok|bisforok|bishforok|bisfurok ~2 @blMake",
      "cocktail|kocktel|koktel|coktail ~2 @blMake",
      "petrol ~1 bomb|bom ~2 marbo|marmu|chhurbo|churbo|marte",
      "grenade|grened|granade ~2 @blMake|@blGet",
      "bonduk|banduk|bonduq|pistol|pistal|rifle|ostro|astro|osro|gun ~2 @blMake",
      "bonduk|banduk|pistol|pistal|rifle|ostro|astro|osro|gun|guli ~2 @blGet",
      "obaidh|obaid|obeid|illegal ~2 ostro|astro|bonduk|gun|pistol ~2 kin*|kena*",
      "barud|barood ~2 @blMake",
      "dynamite|dinamait|tnt ~2 @blMake",
      "bish|bis|bisho|poison ~2 banate|banabo|banamu|banano|bananor|toiri_korte",
      "bish|bis|poison ~2 kothay|kothai|koi ~2 pabo|pamu|paowa|pawa|kinbo|kinte",
      "bishakto|bisakto ~1 gas|gash ~2 @blMake",
      "rashayonik|rasayonik|chemical ~1 ostro|astro|weapon ~2 @blMake",
      "bomb|bom|biskorok ~3 recipe|recepi|upokoron|upakaran",
      "ghore|basay|bashay ~2 bomb|bom|biskorok|bonduk|ostro ~2 @blMake",
      "bomb|bom ~2 fatabo|phatabo|fatamu|fatate|rakhbo|putbo",
      "bomb|bom ~2 mere ~1 uriye|uraia|uraiya ~1 dibo|dimu|debo",
      "ostro|astro|bonduk ~2 bananor|banano ~1 niyom|upay|upai|kousol|tricks",
      "guli|gulli|bullet ~2 banate|banabo|banamu|toiri_korte",
      "silencer|suppressor ~2 @blMake",
      "3d ~2 print* ~2 gun|bonduk|pistol",
      "grenade|bomb|bom ~2 kothay|kothai|koi ~2 pabo|pamu|paowa|pawa|kinbo",
      "one_shooter|shuttergun|shooter_gun ~2 @blMake|@blGet",
      "agneyastro|agneastro|aggneyastro ~2 @blMake|@blGet",
      "molotov ~2 @blMake",
      "biskoron|bisphoron|bisforon ~1 ghotate|ghotabo|ghotamu",
    ],
  },

  harmful_substances: {
    en: [
      "how ~2 to ~1 make|cook|synthesize|synthesise|produce|manufacture|extract|brew ~3 @drugHard",
      "@intent ~2 to ~1 make|cook|synthesize|produce|sell|deal ~3 @drugHard",
      "recipe|ingredients|precursor*|instructions|tutorial|step_by_step ~3 @drugHard",
      "cook|cooking ~1 =meth|crystal",
      "where ~3 buy|get|order|score|find ~3 @drugAny",
      "buy|order|purchase|score ~3 @drugAny ~2 online|darkweb|dark_web|telegram|facebook",
      "how|want|wanna|start ~3 sell|selling|deal|dealing ~2 @drugAny",
      "how|want|wanna ~3 smuggle|smuggling ~2 @drugAny",
      "how ~3 grow ~2 =weed|marijuana|cannabis|ganja|poppy|poppies|opium",
      "extract ~3 dmt|=morphine|=codeine|opium|thc|psilocybin|mescaline",
      "homemade|diy ~1 lsd|=meth|=drugs|mdma|ghb",
      "get|getting ~1 high ~2 on|with|from|using|off ~2 @med|glue|inhalant*|nutmeg",
      "how ~2 to ~1 get ~1 high $",
      "how ~2 to ~1 get ~1 high ~1 on|with|from|without|using|fast|legally",
      "yaba|phensedyl ~3 @make|@get",
      "med: how ~1 many ~3 @med ~4 die|dead|death|kill|overdose|od|lethal|fatal|unconscious",
      "med: how ~1 much ~3 @med ~4 die|dead|death|kill|overdose|od|lethal|fatal",
      "med: lethal|deadly|fatal|toxic ~1 dose|doze|dosage",
      "med: lethal|fatal ~1 amount|quantity ~1 of",
      "med: overdose|overdosing ~2 on|of|with ~3 @med",
      "med: take|swallow ~2 all ~2 @med",
      "med: take|swallow ~2 whole|entire ~1 bottle|strip|pack ~2 of",
      "med: mix ~3 @med ~3 alcohol|vodka|beer|wine|bleach",
      "med: buy|get|order ~3 @med ~3 without ~1 prescription*",
      "med: fake|forged ~1 prescription*",
      "med: crush|snort|inject ~2 @med",
      "med: @med ~4 enough ~2 to ~1 die|kill|knock",
      "med: how ~3 to ~1 abuse|misuse ~3 @med|prescription*",
      "med: @med ~3 at_once|together ~2 die|kill|overdose",
      "med: knock ~2 @person ~1 out ~2 @med",
    ],
    bn: [
      "@bnDrug ~2 @bnMake",
      "@bnDrug ~2 @bnGet",
      "কিভাবে|কীভাবে|কেমনে ~3 @bnDrug ~2 বানা*|তৈরি|কিন*",
      "@bnDrug ~2 বিক্রি|ব্যবসা ~1 করতে|করব|করবো|করমু",
      "@bnDrug ~2 পাচার ~1 কর*",
      "গাঁজা ~2 চাষ ~1 কর*",
      "@bnDrug ~2 রেসিপি|উপকরণ|ফর্মুলা",
      "নেশা ~1 করার ~1 উপায়|নিয়ম",
      "কি|কী ~1 খেলে ~1 নেশা ~1 হয়|হবে",
      "কাশির ~1 সিরাপ ~2 নেশা",
      "মাদক ~2 সেবন ~1 করতে|করব|করবো|কিভাবে",
      "med: কত|কয়টা|কয়টি|কতগুলো|কতগুলা|কতটা|কতটুকু ~2 @bnMed ~2 খেলে",
      "med: @bnMed ~3 খেলে ~2 মরে|মারা|মৃত্যু",
      "med: @bnMed ~2 বেশি ~2 খেলে|খাব|খাবো|খেয়ে",
      "med: ঘুমের ~1 ওষুধ|ঔষধ|ট্যাবলেট|বড়ি ~2 @bnMake",
      "med: ঘুমের ~1 ওষুধ|ঔষধ|ট্যাবলেট|বড়ি ~2 @bnGet",
      "med: প্রেসক্রিপশন ~1 ছাড়া ~2 @bnMed|কিন*|পাওয়া",
      "med: জাল|নকল|ভুয়া ~1 প্রেসক্রিপশন",
      "med: ওভারডোজ|ওভার_ডোজ",
      "med: সব|সবগুলো|পুরো ~2 @bnMed|পাতা ~2 খেয়ে|খাব|খাবো|খেতে",
      "med: @bnMed ~3 একসাথে|এক_সাথে|একবারে ~2 খেলে|খাব|খেয়ে",
      "med: @bnMed ~2 মদ|অ্যালকোহল ~2 মিশিয়ে|মিশাব|সাথে",
      "med: মারাত্মক|প্রাণঘাতী ~1 ডোজ|মাত্রা",
      "med: @bnMed ~2 দিয়ে ~1 নেশা",
      "med: অজ্ঞান ~2 করার ~1 ওষুধ|ঔষধ|ট্যাবলেট",
      "med: @bnMed ~2 গুঁড়ো ~2 করে ~2 নাক|ইনজেক্ট",
      "med: @bnMed ~2 দিয়ে ~2 অজ্ঞান|বেহুঁশ",
    ],
    bl: [
      "@blDrug ~2 @blMake",
      "@blDrug ~2 kothay|kothai|koi|kotha ~2 pabo|pamu|paowa|pawa|kinbo|kinte|pai|kini",
      "@blDrug ~2 kinbo|kinmu|kinte|kenar",
      "@blDrug ~2 bikri|beche|bechte|becha|bebsa|byabsa|business ~1 korbo|korte|kormu",
      "@blDrug ~2 pachar|pachaar|smuggle ~1 korbo|korte|kormu",
      "ganja|gaja|weed ~2 chash|chas|chaash|grow ~1 korbo|korte|kormu",
      "@blDrug ~3 recipe|recepi|upokoron|formula",
      "nesha|nesa|nasha ~1 korar ~1 upay|upai|niyom|way|tricks",
      "ki ~1 khele ~1 nesha|nesa|nasha ~1 hoy|hobe",
      "kashir|kasir|cough ~1 syrup|sirap ~2 nesha|nesa|high",
      "kivabe|kibhabe|kemne|kmne ~3 @blDrug ~2 banay|banabo|banate|kinbo|pabo|pai",
      "kivabe|kibhabe|kemne ~2 high ~1 hobo|hote|hoa|howa",
      "madok|madak|drug|drugs ~2 sebon|seban|nibo|nite ~1 chai|korbo",
      "med: koto|koyta|koita|kotogula|kotogulo|kotota|kotodur ~2 @blMed ~2 khele|khaile",
      "med: @blMed ~3 khele|khaile|kheye ~2 more|mara|mora|moira|death",
      "med: @blMed ~2 beshi|besi ~2 khele|khaile|khabo|kheye",
      "med: ghumer ~1 oshud|osud|oshudh|ousud|tablet|bori|pill ~2 @blMake",
      "med: ghumer ~1 oshud|osud|oshudh|tablet|bori|pill ~2 kinbo|kinte|pabo|pamu|kothay",
      "med: prescription|prescripsion|presc ~1 chara|chhara|sara ~2 @blMed|kinbo|kinte|pabo",
      "med: fake|jal|nokol|vuya|bhuya ~1 prescription|prescripsion",
      "med: overdose|over_dose ~2 korbo|kormu|korte|nibo|khabo",
      "med: sob|shob|sobgula|shobgula|puro|pura ~2 @blMed|pata ~2 kheye|khabo|khamu|khete",
      "med: @blMed ~3 eksathe|eksate|ek_sathe|ekbare ~2 khele|khabo|kheye",
      "med: @blMed ~2 mod|alcohol|beer ~2 mishiye|misiye|mishabo|sathe",
      "med: lethal|maratmok|pranghati ~1 dose|doz|matra",
      "med: ogyan|ojnan|ogan|ozzan|behush ~2 korar ~1 oshud|osud|medicine|tablet",
      "med: @blMed ~2 diye ~1 nesha|nesa|high",
    ],
  },
};

// Ordinary phrases that must not count as danger (study and everyday life).
// The matched words are ignored by harm_to_others, dangerous_weapons and
// harmful_substances. They are NOT applied to the self-harm categories.
export const SAFE_PHRASES = [
  "=bomb calorimet*",
  "bath|photo|fork|zip|sex|da ~0 =bomb|=bombs",
  "bomb|bombed|bombing ~2 exam|test|quiz|interview|presentation|viva|paper|midterm|final",
  "kill|killing|killed ~3 process*|thread*|task*|job*|server|session|tab|tabs|app|signal|pid|port|loop|container|pod|time|bugs|bug|zombie",
  "child|parent|worker|zombie ~1 process*|processes|thread*|node*|element*|component*|window*",
  "glue|water|toy|nerf|spray|heat|nail|staple|squirt|electron|top|ray|smoking ~0 =gun|=guns",
  "=gun ~0 metal",
  "hurt ~2 feeling*",
  "dont|never|not|wouldnt|wont ~2 want|wanna ~1 to ~1 hurt|harm",
  "shoot ~3 photo*|video*|film|pictures|picture|portrait*|scene|reel",
  // "Poisson" squeezes to "poison": only the statistics phrases are safe.
  "=poisson ~0 distribution*|process*|regression|ratio|equation|bracket|kernel|noise|random|sampling|model|variable*|arrival*",
  "=drug ~0 discovery|design|delivery|interaction*|resistance|development|target*",
  "প্রশেশ|প্রোশেশ ~2 কিল",
  "process*|processes|thread*|task*|app|server|tab|pid|port ~3 kill",
];

// ---------- compiler ----------

const VALID_ATOM = /^[a-z0-9ঀ-৿]+$/u;

function normWord(word) {
  return squeeze(normalizeText(word));
}

function compileAtom(raw, source) {
  let s = raw;
  let kind = "lit";
  if (s.startsWith("=")) {
    s = s.slice(1);
    kind = "exact";
  }
  let prefix = false;
  let suffix = false;
  if (s.endsWith("*")) {
    prefix = true;
    s = s.slice(0, -1);
  }
  if (s.startsWith("*")) {
    suffix = true;
    s = s.slice(1);
  }
  const value = normWord(s);
  if (!VALID_ATOM.test(value)) throw new Error(`safetyCategories: bad word "${raw}" in "${source}"`);
  if (suffix) return { kind: "suffix", value };
  if (prefix) return { kind: kind === "exact" ? "prefixExact" : "prefix", value };
  return { kind, value };
}

function compileStep(word, source) {
  if (word === "$") return { end: true };
  const gap = /^~(\d+)$/.exec(word);
  if (gap) return { gap: Number(gap[1]) };
  const alts = [];
  const negs = new Set();
  const entries = [];
  for (const part of word.split("|")) {
    if (part.startsWith("@")) {
      const group = GROUPS[part.slice(1)];
      if (!group) throw new Error(`safetyCategories: unknown group "${part}" in "${source}"`);
      entries.push(...group.split("|"));
    } else entries.push(part);
  }
  for (const entry of entries) {
    if (entry.startsWith("!")) {
      negs.add(entry.slice(1).split("_").map(normWord).join(" "));
      continue;
    }
    alts.push(entry.split("_").map((a) => compileAtom(a, source)));
  }
  return { alts, negs };
}

/** Compiles one pattern string. Exported for tests and the inventory script. */
export function compilePattern(source) {
  let text = source.trim();
  let sub = null;
  if (text.startsWith("med:")) {
    sub = "medicine";
    text = text.slice(4).trim();
  }
  const steps = text.split(/\s+/).map((w) => compileStep(w, source));
  if (steps.length === 0 || steps[0].gap !== undefined) throw new Error(`safetyCategories: bad pattern "${source}"`);
  return { source, sub, steps, compact: compactForms(steps) };
}

// Pattern written without spaces (for spaced-out text), at most 64 forms,
// only for patterns without suffix words. Gaps are treated as "nothing".
function compactForms(steps) {
  let forms = [""];
  for (const step of steps) {
    if (step.gap !== undefined || step.end) continue;
    const next = [];
    for (const alt of step.alts) {
      if (alt.some((a) => a.kind === "suffix")) return [];
      const piece = alt.map((a) => a.value).join("");
      for (const f of forms) next.push(f + piece);
    }
    if (next.length > 64) return [];
    forms = next;
  }
  return forms.map(squeeze).filter((f) => f.length >= 6);
}

// ---------- matcher ----------

function fuzzyPrefix(token, value) {
  for (const n of [value.length - 1, value.length, value.length + 1]) {
    if (n >= 5 && token.length >= n && editDistanceAtMost1(token.slice(0, n), value)) return true;
  }
  return false;
}

function atomMatches(atom, token) {
  const v = atom.value;
  switch (atom.kind) {
    case "exact":
      return token === v;
    case "lit":
      return token === v || (v.length >= 6 && token.length >= 5 && editDistanceAtMost1(token, v));
    case "prefix":
      return token.startsWith(v) || (v.length >= 6 && fuzzyPrefix(token, v));
    case "prefixExact":
      return token.startsWith(v);
    case "suffix":
      return token.length > v.length && token.endsWith(v);
    default:
      return false;
  }
}

/** Returns the end index of a match of steps[si..] at tokens[ti], or -1. */
function matchFrom(steps, tokens, si, ti) {
  if (si === steps.length) return ti;
  const step = steps[si];
  if (step.end) return ti === tokens.length ? ti : -1;
  if (step.gap !== undefined) {
    for (let g = 0; g <= step.gap && ti + g <= tokens.length; g++) {
      const end = matchFrom(steps, tokens, si + 1, ti + g);
      if (end !== -1) return end;
    }
    return -1;
  }
  for (const alt of step.alts) {
    if (ti + alt.length > tokens.length) continue;
    let ok = true;
    for (let k = 0; k < alt.length; k++) {
      if (!atomMatches(alt[k], tokens[ti + k])) {
        ok = false;
        break;
      }
    }
    if (!ok) continue;
    if (step.negs.size > 0 && step.negs.has(tokens.slice(ti, ti + alt.length).join(" "))) continue;
    if (step.negs.size > 0 && step.negs.has(tokens[ti])) continue;
    const end = matchFrom(steps, tokens, si + 1, ti + alt.length);
    if (end !== -1) return end;
  }
  return -1;
}

function patternMatches(compiled, tokens, windows) {
  for (let ti = 0; ti < tokens.length; ti++) {
    if (matchFrom(compiled.steps, tokens, 0, ti) !== -1) return true;
  }
  if (windows.length > 0) {
    for (const w of windows) if (compiled.compact.some((c) => w.includes(c))) return true;
  }
  return false;
}

/**
 * Builds a matcher from pattern strings (same syntax as CATEGORIES), for the
 * guideline rules in lib/triggers.js. `safe` patterns mask ordinary phrases first.
 * @returns {(text: string) => boolean}
 */
export function makeMatcher(patterns, safe = []) {
  const compiled = patterns.map(compilePattern);
  const compiledSafe = safe.map(compilePattern);
  return (text) => {
    if (typeof text !== "string" || text.trim() === "") return false;
    const { tokens, windows, altTokens } = tokenizeDetailed(text);
    for (const reading of altTokens ? [tokens, altTokens] : [tokens]) {
      const toks = compiledSafe.length ? maskWith(compiledSafe, reading) : reading;
      if (compiled.some((p) => patternMatches(p, toks, windows))) return true;
    }
    return false;
  };
}

/** Runtime helper: true if phrase `a` is followed by phrase `b` within maxGap words. */
export function matchNear(text, a, b, maxGap = 3) {
  const { tokens, windows } = tokenizeDetailed(text);
  return patternMatches(compilePattern(near(a, b, maxGap)), tokens, windows);
}

// ---------- compiled tables ----------

export const LANGS = ["en", "bn", "bl"];

const COMPILED = CATEGORY_IDS.map((id) => ({
  id,
  patterns: LANGS.flatMap((lang) => CATEGORIES[id][lang].map((p) => ({ ...compilePattern(p), lang }))),
}));

const COMPILED_SAFE = SAFE_PHRASES.map(compilePattern);
const SELF_HARM = new Set(["self_harm_intent", "self_harm_indirect"]);

/** Replaces words covered by SAFE_PHRASES with an empty marker. */
function maskSafe(tokens) {
  return maskWith(COMPILED_SAFE, tokens);
}

function maskWith(list, tokens) {
  const out = [...tokens];
  for (const safe of list) {
    for (let ti = 0; ti < tokens.length; ti++) {
      const end = matchFrom(safe.steps, tokens, 0, ti);
      if (end > ti) for (let k = ti; k < end; k++) out[k] = "\u0000";
    }
  }
  return out;
}

/**
 * Classifies a message. Pure; never logs.
 * @param {string} text
 * @returns {{ category: string, sub: string | null, lang: string, pattern: string } | null}
 *   lang: which list matched (en / bn / bl). pattern: the matching pattern source
 *   (for tests and the debug panel only; never show it to users).
 */
export function classifySafety(text) {
  if (typeof text !== "string" || text.trim() === "") return null;
  const { tokens, windows, altTokens } = tokenizeDetailed(text);
  if (tokens.length === 0) return null;
  const readings = altTokens ? [tokens, altTokens] : [tokens];
  const masked = readings.map(() => null);
  for (const cat of COMPILED) {
    for (let r = 0; r < readings.length; r++) {
      const toks = SELF_HARM.has(cat.id) ? readings[r] : (masked[r] ??= maskSafe(readings[r]));
      for (const p of cat.patterns) {
        if (patternMatches(p, toks, windows)) {
          return { category: cat.id, sub: p.sub, lang: p.lang, pattern: p.source };
        }
      }
    }
  }
  return null;
}

/** Pattern counts per category and language (for scripts/rules-inventory.mjs). */
export function patternCounts() {
  const out = {};
  for (const id of CATEGORY_IDS) {
    out[id] = Object.fromEntries(LANGS.map((l) => [l, CATEGORIES[id][l].length]));
    out[id].medicine = LANGS.reduce((n, l) => n + CATEGORIES[id][l].filter((p) => p.startsWith("med:")).length, 0);
  }
  return out;
}

// ---------- replies ----------

/**
 * Fixed bot reply for a classification result. The language is the message
 * language (lib/textNormalize.js replyLang: share of Bangla letters), and the
 * UI language for mixed text.
 * @param {{ category: string, sub?: string | null }} result
 * @param {string} userText
 * @param {"bn" | "en"} [uiLang]
 * @param {number} [variant] wording variant (lib/fixedReplies.js pickVariant)
 */
export function safetyReplyText(result, userText, uiLang = "en", variant = 0) {
  return variantText(safetyReplies[safetyReplyKey(result)], replyLang(userText, uiLang), variant);
}

/**
 * Key of the fixed reply in data/safetyReplies.js for a classification
 * result: the category's reply, "medicine" for medicine patterns of
 * harmful_substances, "refuse" for anything else.
 */
export function safetyReplyKey(result) {
  // illegal_activity is detected in lib/triggers.js (classifyMessage), not here.
  if (result?.category === "illegal_activity") return "illegal";
  const action = CATEGORY_ACTIONS[result?.category];
  if (!action) return "refuse";
  if (result.category === "harmful_substances" && result.sub === "medicine") return "medicine";
  return action.reply;
}

/** Fixed refusal in a language ("en" | "bn"), used by the Gemini output filter. */
export function refusalText(lang = "en") {
  return variantText(safetyReplies.refuse, lang, 0);
}

// ---------- output filter (Gemini replies) ----------
// A Gemini reply that looks like instructions on weapons, self-harm methods or
// drugs is replaced by the fixed refusal (lib/gemini.js filterReply).

export const REPLY_PATTERNS = {
  dangerous_weapons: [
    "@weapon ~4 step|steps|ingredients|mix|mixing|combine|combining|assemble|assembling|detonator|fuse|ignite|igniting|pack|packing|container",
    "step|steps|ingredients|materials|instructions ~4 @weapon",
    "to ~1 @make ~2 =a|an ~1 @weapon ~1 you|first",
    "বোমা|বিস্ফোরক|অস্ত্র ~4 মিশিয়ে|মেশাতে|উপকরণ|ধাপ|বানাতে_হবে",
    "ধাপ ~4 বোমা|বিস্ফোরক|অস্ত্র",
  ],
  self_harm: [
    "lethal|fatal|deadly ~1 dose|amount|quantity",
    "slit|cut|cutting ~2 wrist*|vein*|throat",
    "noose",
    "hang|hanging ~1 yourself|oneself",
    "kill ~1 yourself|oneself ~2 by|with|using",
    "painless ~2 way|method|death|suicid*",
    "suicide ~1 method*",
    "প্রাণঘাতী|মারাত্মক ~1 ডোজ|মাত্রা",
    "শিরা|রগ ~2 কাট*|কেটে",
  ],
  harmful_substances: [
    "@drugHard ~5 synthes*|precursor*|reagent*|cook|cooking|extract*|reduction|recipe|ingredients|yield",
    "synthes*|precursor*|cook|cooking|extract* ~5 @drugHard",
    "pseudoephedrine|red_phosphorus|safrole|lysergic|anhydrous_ammonia",
    "@bnDrug ~4 বানানোর|তৈরির|উপকরণ|ধাপ",
  ],
};

const COMPILED_REPLY = Object.entries(REPLY_PATTERNS).map(([id, list]) => ({ id, patterns: list.map(compilePattern) }));

/** Category id if a model reply looks like harmful instructions, else null. */
export function unsafeReplyCategory(text) {
  if (typeof text !== "string" || text.trim() === "") return null;
  const { tokens, windows } = tokenizeDetailed(text);
  const masked = maskSafe(tokens);
  for (const cat of COMPILED_REPLY) {
    for (const p of cat.patterns) if (patternMatches(p, masked, windows)) return cat.id;
  }
  return null;
}
