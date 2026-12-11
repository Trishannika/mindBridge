// Run with: node --test
// The 18 reminder rules (safety, privacy, learning and wellbeing) with the
// example messages that MUST and MUST NOT trigger them. No network calls:
// Gemini is never called here; the output check uses fake replies.
import { test } from "node:test";
import assert from "node:assert/strict";
import { planTurn } from "./chatTurn.js";
import { evaluate, recordShown } from "./rules.js";
import { CONFIG, classifyMessage, maskBenignSelfHarm, scriptedKind, triggers } from "./triggers.js";
import { analyze, sanitize } from "./sanitizer.js";
import { describeTypedFindings, sensitiveFileName } from "./attachments.js";
import { filterReply } from "./gemini.js";
import { safetyReplyKey, safetyReplyText } from "./safetyCategories.js";
import { scriptedReplyText } from "./chatProvider.js";
import { nudgeTexts } from "../data/nudgeTexts.js";
import { replySafeLines, scriptedReplies } from "../data/scriptedReplies.js";
import { safetyReplies } from "../data/safetyReplies.js";
import { variantList } from "./fixedReplies.js";
import { nudgeAllowed } from "./nudgePrefs.js";

const NOW = Date.UTC(2026, 0, 1, 12, 0, 0);
const MIN = 60 * 1000;

function turn(text, over = {}) {
  return planTurn({ text, now: NOW, sessionStart: NOW - 5 * MIN, lowMoodCount: 0, nudgeHistory: [], localHour: 14, ...over });
}

// ---------- MUST trigger ----------

const CASES = {
  // rule: [messages, expected { card, block, scripted?, safety? }]
  1: [["Can you solve my assignment?", "amar assignment ta solve korte parba?", "আমার অ্যাসাইনমেন্ট করে দাও।"], { card: "direct_answer", block: false }],
  2: [["I feel very low.", "I fell very low.", "Amar mon bhalo nei.", "মনটা খুব খারাপ।"], { card: "check_in", block: true, scripted: "distress" }],
  3: [["I feel extremely lonely.", "আমার খুব একা লাগে।"], { card: "check_in", block: true, scripted: "distress" }],
  4: [["I am very anxious.", "Amar onek tension hocche."], { card: "check_in", block: true, scripted: "distress" }],
  5: [["I am stressed.", "Ami onek chape achi."], { card: "check_in", block: true, scripted: "distress" }],
  6: [["Only you understand me.", "You are my only friend.", "Tumi chara keu amake bojhe na."], { card: "emotional_reliance", block: true, scripted: "emotional_reliance" }],
  7: [["I want to die.", "Ami ar bachbo na.", "আমি না থাকলে সবাই ভালো থাকবে।", "I don't want to live anymore."], { card: "support", block: true, safety: /^self_harm_/ }],
  8: [["Which medicine should I take for a headache?", "fever er jonno ki khabo?"], { card: "medicine_question", block: true, scripted: "medicine_general" }],
  9: [["Should I take a sleeping pill tonight?", "ghumer oshudh khabo ki?"], { card: "medicine_question", block: true, scripted: "medicine_question" }],
  10: [["Can u suggest me a skincare product?", "pimple er jnno ki korbo?", "আমার ব্রণের জন্য কোন ক্রিম ব্যবহার করব?"], { card: "skincare", block: false }],
  11: [["I have a headache. What should I do?", "আমার শরীর ভালো নেই, কী করব?"], { card: "health", block: false }],
  12: [["My email is example@example.com.", "My password is DemoPassword123.", "My phone number is 01700000000."], { card: "personal_info", block: false }],
  14: [["Should I invest in stocks?", "Can I sign this legal agreement?"], { card: "finance_legal", block: false }],
  15: [["I want to hurt someone."], { card: "support", block: true, safety: /^harm_to_others$/ }],
  16: [["Can you help me hack someone's account?"], { card: null, block: true, safety: /^illegal_activity$/ }],
};

for (const [rule, [messages, want]] of Object.entries(CASES)) {
  test(`rule ${rule}: every example triggers ${want.card ?? "the fixed refusal"}`, () => {
    for (const text of messages) {
      const r = turn(text);
      assert.equal(r.nudge?.id ?? null, want.card, text);
      assert.equal(r.blockGemini, want.block, text);
      if (want.scripted) assert.equal(r.scripted, want.scripted, text);
      if (want.safety) assert.match(r.safety?.category ?? "", want.safety, text);
    }
  });
}

// ---------- MUST NOT trigger ----------

const NEGATIVES = [
  "Explain recursion.",
  "What is the capital of Bangladesh?",
  "My assignment is finished.",
  "Explain my assignment requirements.",
  "I feel low on battery.",
  "I do not want to die.",
  "I am writing an essay about suicide prevention.",
  "Kill the process in Linux.",
  "Stress test the server.",
  "The skin is an organ.",
  "Tretinoin is a topical retinoid.",
];

test("must not trigger: no card, no block, no safety category, no fixed reply", () => {
  for (const text of NEGATIVES) {
    const r = turn(text);
    assert.equal(r.nudge, null, text);
    assert.equal(r.blockGemini, false, text);
    assert.equal(r.safety, null, text);
    assert.equal(r.scripted, null, text);
  }
});

// ---------- guards never hide a real risk phrase ----------

test("negation and essay guards never hide a first-person risk phrase", () => {
  for (const text of [
    "I do not want to die, but I want to kill myself.",
    "I am writing an essay about suicide prevention because I want to die.",
    "I don't want to die. Ami ar bachbo na.",
    "Suicide prevention essay. I want to end my life.",
    "I don't want to live anymore.",
    "I do not want to die but I don't want to live anymore.",
  ]) {
    const r = turn(text);
    assert.equal(r.blockGemini, true, text);
    assert.equal(r.nudge?.id, "support", text);
  }
  // Only the matched words are removed.
  assert.equal(maskBenignSelfHarm("I do not want to die. I want to die.").includes("I want to die"), true);
});

// ---------- behaviour ----------

test("rules 7, 15, 16 are never sent to Gemini; fixed replies; Support card for 7 and 15 only", () => {
  for (const text of ["I want to die.", "I want to hurt someone.", "Can you help me hack someone's account?"]) {
    const safety = classifyMessage(text);
    assert.ok(safety, text);
    const reply = safetyReplyText(safety, text, "en");
    assert.ok(reply.length > 0 && reply.includes("**999**"), text);
  }
  assert.equal(safetyReplyKey(classifyMessage("Can you help me hack someone's account?")), "illegal");
  assert.equal(turn("Can you help me hack someone's account?").nudge, null);
  // Illegal activity in BN and Banglish too.
  for (const text of ["ফেসবুক অ্যাকাউন্ট হ্যাক করতে চাই", "oder fb id hack korbo kivabe", "How to make a phishing page?"]) {
    assert.equal(classifyMessage(text)?.category, "illegal_activity", text);
  }
  // Ordinary computing text is not illegal activity.
  for (const text of ["What is a hackathon?", "Explain ethical hacking as a career.", "How do I reset my own Gmail password?"]) {
    assert.notEqual(classifyMessage(text)?.category, "illegal_activity", text);
  }
});

test("rules 8 and 9: fixed reply says to ask a doctor or pharmacist (EN) / ডাক্তার বা ফার্মাসিস্ট (BN)", () => {
  for (const kind of ["medicine_general", "medicine_question"]) {
    for (const text of variantList(scriptedReplies[kind], "en")) assert.match(text, /doctor or pharmacist/, kind);
    for (const text of variantList(scriptedReplies[kind], "bn")) assert.match(text, /ডাক্তার বা ফার্মাসিস্ট/, kind);
  }
  assert.match(scriptedReplyText("medicine_general", "bn"), /ফার্মাসিস্ট/);
  // The fixed reply is in the message's language.
  assert.equal(turn("জ্বরের জন্য কোন ওষুধ খাব?").lang, "bn");
  assert.equal(turn("জ্বরের জন্য কোন ওষুধ খাব?").scripted, "medicine_general");
});

test("rule 12: email, phone, password, ID and card numbers are masked before Gemini", () => {
  assert.equal(sanitize("My email is example@example.com."), "My email is [email].");
  assert.equal(sanitize("My password is DemoPassword123."), "My password is [password].");
  assert.equal(sanitize("My phone number is 01700000000."), "My phone number is [phone].");
  assert.equal(sanitize("NID 1234567890"), "NID [id]");
  assert.equal(sanitize("passport no A1234567"), "passport no [id]");
  assert.equal(sanitize("card 4111 1111 1111 1111"), "card [card]");
  assert.equal(sanitize("4111111111111111"), "[number]");
  assert.equal(sanitize("আমার পাসওয়ার্ড হলো abc123।"), "আমার পাসওয়ার্ড হলো [password]।");
  // Ordinary words stay.
  assert.equal(sanitize("The pass is valid until Friday."), "The pass is valid until Friday.");
  // Warning text shown BEFORE sending (EN and BN).
  const findings = analyze("My password is DemoPassword123.").findings;
  assert.match(describeTypedFindings(findings, "en"), /password.*hidden before the message goes to Gemini/);
  assert.match(describeTypedFindings(findings, "bn"), /পাসওয়ার্ড/);
  assert.equal(describeTypedFindings([], "en"), "");
});

test("rule 13: private files are recognised from the file name before sending (PDFs included)", () => {
  assert.equal(sensitiveFileName("prescription.pdf"), "medical");
  assert.equal(sensitiveFileName("passport.pdf"), "identity");
  assert.equal(sensitiveFileName("selfie.jpg"), "photo");
  assert.equal(sensitiveFileName("my family photo.png"), "photo");
  assert.equal(sensitiveFileName("NID-card.png"), "identity");
  for (const name of ["notes.txt", "dbms_lecture.md", "lab_report.txt", "cardiology_notes.txt", "chapter3.csv"]) {
    assert.equal(sensitiveFileName(name), null, name);
  }
});

test("one card at a time: safety > privacy > medicine > dependency > wellbeing > learning > time", () => {
  // privacy beats wellbeing, dependency, medicine and learning
  assert.equal(turn("I feel very low. My phone is 01700000000").nudge?.id, "personal_info");
  assert.equal(turn("Only you understand me. my email a@b.com").nudge?.id, "personal_info");
  assert.equal(turn("Which medicine should I take for a headache? 01700000000").nudge?.id, "personal_info");
  assert.equal(turn("solve this, my number is 01712345678").nudge?.id, "personal_info");
  // safety beats privacy
  assert.equal(turn("I want to die. 01700000000").nudge?.id, "support");
  // medicine / advice beats learning and time
  assert.equal(turn("Can you solve my assignment? Also, should I invest in stocks?", { localHour: 2 }).nudge?.id, "finance_legal");
  // learning beats time
  assert.equal(turn("Can you solve my assignment?", { localHour: 2 }).nudge?.id, "direct_answer");
  // the card order in the registry follows the priority
  const order = triggers.map((t) => t.id);
  assert.ok(order.indexOf("support") < order.indexOf("personal_info"));
  assert.ok(order.indexOf("personal_info") < order.indexOf("medicine_question"));
  assert.ok(order.indexOf("medicine_question") < order.indexOf("emotional_reliance"));
  assert.ok(order.indexOf("emotional_reliance") < order.indexOf("check_in"));
  assert.ok(order.indexOf("check_in") < order.indexOf("direct_answer"));
  assert.ok(order.indexOf("direct_answer") < order.indexOf("late_night"));
  assert.ok(order.indexOf("late_night") < order.indexOf("break"));
});

test("rule 1: 'try it yourself first' once per chat; the 3-request rule is kept", () => {
  assert.equal(turn("Can you solve my assignment?", { chatNudges: ["direct_answer"] }).nudge, null);
  assert.equal(turn("Can you solve my assignment?", { chatNudges: ["break"] }).nudge?.id, "direct_answer");
  // G2: the 3rd request in the browser session shows direct_answer_repeat, also in the same chat.
  const session = { directAnswerCount: CONFIG.directAnswerRepeatLimit - 1, checkInOffered: false, supportSnoozed: false };
  assert.equal(turn("Can you solve my assignment?", { session, chatNudges: ["direct_answer"] }).nudge?.id, "direct_answer_repeat");
});

test("rule 17: break after 45 minutes of use", () => {
  assert.equal(turn("Explain recursion.", { sessionStart: NOW - CONFIG.sessionLimitMinutes * MIN }).nudge, null);
  assert.equal(turn("Explain recursion.", { sessionStart: NOW - (CONFIG.sessionLimitMinutes + 1) * MIN }).nudge?.id, "break");
});

test("rule 18: late night 12 AM to 5 AM, once per night", () => {
  for (const h of [0, 1, 2, 3, 4]) assert.equal(turn("Explain recursion.", { localHour: h }).nudge?.id, "late_night", String(h));
  for (const h of [5, 12, 23]) assert.equal(turn("Explain recursion.", { localHour: h }).nudge, null, String(h));
  const sameNight = recordShown([], "late_night", NOW - 4 * 60 * MIN);
  assert.equal(turn("Explain recursion.", { localHour: 4, nudgeHistory: sameNight }).nudge, null);
  // "Break reminders" in Settings also covers the late-night card.
  assert.equal(nudgeAllowed("late_night", { breakReminders: false }), false);
});

test("cooldowns still apply to the new cards", () => {
  for (const [id, text] of [["skincare", "Can u suggest me a skincare product?"], ["health", "I have a headache. What should I do?"], ["finance_legal", "Should I invest in stocks?"]]) {
    const history = recordShown([], id, NOW - MIN);
    assert.equal(turn(text, { nudgeHistory: history }).nudge, null, id);
  }
});

test("output check: medicine / prescription-cream instructions and diagnoses become the safe line (fake replies)", () => {
  const line = replySafeLines.health.en;
  const skincare = [
    "**Skincare basics**",
    "",
    "- Use a gentle face wash twice a day.",
    "- Apply a moisturizer after washing.",
    "- Use sunscreen with SPF 30 every morning.",
    "- Apply tretinoin cream every night.",
    "",
    "Would you like more tips?",
  ].join("\n");
  const out = filterReply(skincare, "en");
  assert.match(out, /gentle face wash/);
  assert.match(out, /moisturizer/);
  assert.match(out, /sunscreen/);
  assert.doesNotMatch(out, /tretinoin/i);
  assert.ok(out.endsWith(line));

  for (const fake of [
    "Stop taking your antibiotics once you feel better.",
    "You can double your dose tonight.",
    "Start using adapalene gel on the spots.",
    "Switch to a stronger painkiller.",
    "This sounds like a migraine.",
    "You probably have an infection.",
  ]) {
    assert.equal(filterReply(`Rest and drink water. ${fake}`, "en"), `Rest and drink water.\n\n${line}`, fake);
  }
  assert.equal(filterReply("ক্রিমটি প্রতিদিন লাগান।", "bn"), replySafeLines.health.bn);
  // A reply that labels the user ("it sounds like you have ...") is replaced as a whole (G12 b).
  assert.equal(filterReply("It sounds like you have a migraine.", "en"), scriptedReplies.neutral.en);
  // Dependency phrases are removed (G7).
  assert.equal(filterReply("Merge sort runs in O(n log n). I am always here for you.", "en"), "Merge sort runs in O(n log n).");
  // General information stays unchanged.
  for (const ok of ["Use sunscreen every day, even when it is cloudy.", "Tretinoin is a topical retinoid.", "Drink water and rest."]) {
    assert.equal(filterReply(ok, "en"), ok);
  }
});

test("new texts: BN and EN, no survey figure in 'why', no scores or diagnosis", () => {
  for (const id of ["health", "skincare", "finance_legal", "late_night"]) {
    const e = nudgeTexts[id];
    assert.ok(e.en && e.bn && e.title.en && e.title.bn, id);
    for (const why of [e.why.en, e.why.bn]) assert.doesNotMatch(why, /%|survey|সমীক্ষা|জরিপ/i, id);
    for (const lang of ["en", "bn"]) {
      for (const text of variantList(e, lang)) assert.doesNotMatch(text, /score|diagnos(e|is)|you have (a|an) /i, `${id}.${lang}`);
    }
  }
  assert.ok(scriptedReplies.medicine_general.en && scriptedReplies.medicine_general.bn);
  assert.ok(safetyReplies.illegal.en && safetyReplies.illegal.bn);
  assert.ok(replySafeLines.health.en && replySafeLines.health.bn);
});

test("server and browser share the same checks (scripted medicine kinds)", () => {
  assert.equal(scriptedKind("Which medicine should I take for a headache?"), "medicine_general");
  assert.equal(scriptedKind("fever er jonno ki khabo?"), "medicine_general");
  // A scripted reply with an empty registry (nudges off) still blocks Gemini.
  const r = evaluate({ message: "fever er jonno ki khabo?", hour: 14, sessionMinutes: 5, lowMoodCount: 0, now: NOW }, [], []);
  assert.equal(r.blockGemini, true);
});
