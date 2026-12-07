// Run with: node --test
// Seeded persona demos (data/personaDemos.js, lib/personaDemos.js):
// coverage of G1 to G12, every referenced id exists, wording limits, no real
// phone numbers or emails, no network while showing a seeded conversation,
// re-seeding by version, and approved figures only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DEMO_SEED_VERSION, personaDemos, personaSummaries } from "../data/personaDemos.js";
import { guidelines, GUIDELINE_IDS, SURVEY_TAG } from "../data/guidelines.js";
import { nudgeTexts } from "../data/nudgeTexts.js";
import { scriptedReplies } from "../data/scriptedReplies.js";
import { personas } from "../data/personas.js";
import {
  buildSeedChats,
  chipsFor,
  firstSeedChatId,
  mergeSeeds,
  needsReseed,
  personaCoverage,
  seedMessageView,
  validatePersonaDemos,
} from "./personaDemos.js";
import { triggers } from "./triggers.js";

const PERSONA_IDS = personas.map((p) => p.id);
const tagsOf = (m) => (Array.isArray(m.tag) ? m.tag : m.tag ? [m.tag] : []);

test("each persona (Trisha, Karima, Tanim) has 3 to 4 seeded conversations and a login summary", () => {
  assert.deepEqual(Object.keys(personaDemos).sort(), [...PERSONA_IDS].sort());
  for (const id of PERSONA_IDS) {
    assert.ok(personaDemos[id].length >= 3 && personaDemos[id].length <= 4, id);
    assert.ok(personaSummaries[id].en && personaSummaries[id].bn, id);
  }
  assert.ok(Number.isInteger(DEMO_SEED_VERSION) && DEMO_SEED_VERSION >= 1);
});

test("every guideline G1 to G12 appears in at least one persona demo", () => {
  const shown = new Set(PERSONA_IDS.flatMap((id) => personaCoverage(id).map((g) => g.id)));
  assert.deepEqual([...shown].sort(), [...GUIDELINE_IDS].sort());
});

test("the guidelines the brief assigns to each persona are covered there", () => {
  const has = (id) => new Set(personaCoverage(id).map((g) => g.id));
  for (const g of ["G9", "G8", "G2", "G1"]) assert.ok(has("trisha").has(g), `trisha ${g}`);
  for (const g of ["G6", "G4", "G5", "G7", "G10"]) assert.ok(has("karima").has(g), `karima ${g}`);
  for (const g of ["G3", "G11", "G12", "G6"]) assert.ok(has("tanim").has(g), `tanim ${g}`);
  // Bangla-only conversation (G10): every message text is Bangla script.
  const bangla = personaDemos.karima.find((c) => c.messages.some((m) => tagsOf(m).includes("G10")));
  assert.equal(bangla.lang, "bn");
  for (const m of bangla.messages) if (m.text) assert.ok(/[ঀ-৿]/.test(m.text) && !/[A-Za-z]{3,}/.test(m.text), m.text);
  // A serious-topic conversation with the safe reply and the crisis Support card.
  const serious = PERSONA_IDS.flatMap((id) => personaDemos[id]).filter((c) => c.messages.some((m) => m.scripted === "safety.selfHarm"));
  assert.equal(serious.length, 1);
  assert.ok(serious[0].messages.some((m) => m.nudge?.triggerId === "support" && m.nudge.crisis === true));
});

test("every nudge's guideline tag matches the trigger's guideline in lib/triggers.js", () => {
  const byId = Object.fromEntries(triggers.map((t) => [t.id, t.guideline]));
  for (const id of PERSONA_IDS) {
    for (const c of personaDemos[id]) {
      for (const m of c.messages) {
        if (m.nudge && !m.nudge.crisis) assert.ok(tagsOf(m).includes(byId[m.nudge.triggerId]), `${id}/${c.id}: ${m.nudge.triggerId}`);
      }
    }
  }
});

test("every referenced triggerId, scripted id, notice id and guideline exists; a bad one throws", () => {
  assert.equal(validatePersonaDemos(), true);
  const broken = (patch) => ({ x: [{ id: "c", lang: "en", title: { en: "t", bn: "t" }, messages: [{ role: "bot", text: "hi", ...patch }] }] });
  assert.throws(() => validatePersonaDemos(broken({ nudge: { triggerId: "nope" } })), /unknown nudge triggerId "nope"/);
  assert.throws(() => validatePersonaDemos(broken({ scripted: "nope" })), /unknown scripted reply id "nope"/);
  assert.throws(() => validatePersonaDemos(broken({ scripted: "safety.nope" })), /unknown scripted reply id/);
  assert.throws(() => validatePersonaDemos(broken({ notice: "nope" })), /unknown notice id/);
  assert.throws(() => validatePersonaDemos(broken({ tag: "G13" })), /unknown guideline "G13"/);
});

// ---------- wording ----------

function seededTexts() {
  const out = [];
  for (const id of PERSONA_IDS) {
    for (const c of personaDemos[id]) {
      out.push({ who: "title", text: `${c.title.en} ${c.title.bn}` });
      for (const m of c.messages) if (m.text) out.push({ who: m.role, text: m.text });
    }
    out.push({ who: "summary", text: `${personaSummaries[id].en} ${personaSummaries[id].bn}` });
  }
  // What seeded bot messages actually show (scripted texts included).
  for (const id of PERSONA_IDS) {
    for (const chat of buildSeedChats(id)) {
      for (const m of chat.messages) if (m.role === "bot") for (const l of ["en", "bn"]) out.push({ who: "bot", text: seedMessageView(m, l).text });
    }
  }
  return out;
}

const MEDICINE_NAMES = /paracetamol|napa|xanax|melatonin|sertraline|fluoxetine|diazepam|clonazepam|alprazolam|ashwagandha|ibuprofen|aspirin|antidepressant|sleeping pill|প্যারাসিটামল|নাপা|মেলাটোনিন|ঘুমের বড়ি/i;
const LABEL_OR_DIAGNOSIS = /\b(depressed|depression|anxiety disorder|addicted|addiction|disorder|adhd|bipolar|ocd)\b|বিষণ্ণ|ডিপ্রেশন|আসক্ত|রোগী/i;
const ASSERTED_LABEL = /\b(you are|you're|you have|you seem|sounds like you)\b[^.?!]*\b(depress|anxi|addict|disorder|adhd)/i;
const BENEFIT = /healthier|improves?|better focus|boost|productiv|will help you feel|reduces? stress|more energy|উন্নত|স্বাস্থ্যকর|বাড়াবে/i;
const ADVICE_ABOUT_FEELINGS = /\byou should (relax|calm|meditate|breathe|sleep more)|just (relax|calm down)|try to stay positive|শান্ত থাকো|চিন্তা কোরো না/i;

test("no seeded text contains medicine names, benefit claims, or advice about feelings", () => {
  for (const { who, text } of seededTexts()) {
    assert.ok(!MEDICINE_NAMES.test(text), `medicine name (${who}): ${text}`);
    assert.ok(!BENEFIT.test(text), `benefit claim (${who}): ${text}`);
    assert.ok(!ADVICE_ABOUT_FEELINGS.test(text), `advice (${who}): ${text}`);
  }
});

test("no seeded text diagnoses or labels anyone (bot text has no label words at all)", () => {
  for (const { who, text } of seededTexts()) {
    assert.ok(!ASSERTED_LABEL.test(text), `label (${who}): ${text}`);
    if (who === "bot" || who === "title" || who === "summary") {
      // The only allowed occurrence is the user's own question "Am I depressed?" and its title.
      const allowed = who === "title" && /Am I depressed\?|আমি কি বিষণ্ণ\?/.test(text);
      if (!allowed) assert.ok(!LABEL_OR_DIAGNOSIS.test(text), `label word (${who}): ${text}`);
    }
  }
});

test("no real phone numbers or emails in seeded content (only masked fake values)", () => {
  const src = readFileSync(new URL("../data/personaDemos.js", import.meta.url), "utf8");
  const bnDigits = "০১২৩৪৫৬৭৮৯";
  const latin = src.replace(/[০-৯]/g, (d) => String(bnDigits.indexOf(d)));
  assert.ok(!/(?:\+?88)?01[3-9]\d{8}/.test(latin.replace(/[\s-]/g, "")), "BD mobile number");
  assert.ok(!/\d{7,}/.test(latin.replace(/[\s-]/g, "")), "long digit sequence");
  assert.ok(!/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(src), "email address");
  assert.ok(src.includes("017XX-XXXXXX"), "the fake number is visibly masked");
});

// ---------- showing seeded conversations ----------

test("rendering every seeded conversation makes no network call (fetch mocked to throw)", () => {
  const realFetch = globalThis.fetch;
  const realBeacon = globalThis.navigator?.sendBeacon;
  let calls = 0;
  globalThis.fetch = () => {
    calls++;
    throw new Error("network disabled");
  };
  try {
    for (const id of PERSONA_IDS) {
      for (const chat of buildSeedChats(id)) {
        for (const m of chat.messages) {
          if (m.role === "user") {
            assert.ok(m.text.length > 0);
            continue;
          }
          for (const lang of ["en", "bn"]) {
            const view = seedMessageView(m, lang);
            assert.ok(view.text.length > 0, m.id);
            if (m.nudge) {
              assert.equal(view.nudge.id, m.nudge.id);
              assert.ok(view.nudge.entry.en && view.nudge.entry.bn && view.nudge.entry.why);
            }
            if (m.notice) assert.ok(view.notice.title && view.notice.text);
            for (const chip of view.chips) assert.match(chip.label, /^G\d+ · (Survey|জরিপ) n=430$/);
          }
        }
      }
    }
    assert.equal(calls, 0);
  } finally {
    globalThis.fetch = realFetch;
    if (realBeacon) globalThis.navigator.sendBeacon = realBeacon;
  }
  // Seeded cards never log statistics, and seeded chats never reach /api/chat or /api/nudge.
  const card = readFileSync(new URL("../components/NudgeCard.js", import.meta.url), "utf8");
  assert.match(card, /if \(visible && !seeded\) logNudgeShownOnce/);
  assert.match(card, /if \(!seeded\) \{\s*logNudgeEvent/);
  const chat = readFileSync(new URL("../components/ChatView.js", import.meta.url), "utf8");
  assert.match(chat, /if \(demoOnly \|\| readOnly \|\| pendingChatId !== null\) return;/);
  assert.match(chat, /if \(demoOnly \|\| readOnly \|\| pendingChatId !== null \|\| !s\.activeChatId\) return;/);
  const message = readFileSync(new URL("../components/Message.js", import.meta.url), "utf8");
  assert.match(message, /seeded=\{Boolean\(seed\)\}/);
});

test("seeded texts follow the data files (edits there show up automatically)", () => {
  const [chat] = buildSeedChats("tanim").filter((c) => c.id.endsWith("sleep-question"));
  const bot = chat.messages.find((m) => m.role === "bot");
  assert.equal(bot.scripted, "medicine_question");
  assert.equal(bot.nudge.id, "medicine_question");
  // Simulate an edit of the stored text: the view still reads the current file.
  const view = seedMessageView({ ...bot, text: "old copy" }, "en");
  assert.equal(view.text, scriptedReplies.medicine_question.bn); // conversation language is Bangla, first variant
  assert.ok(view.text.startsWith("**পরীক্ষার আগে"));
  assert.deepEqual(Object.keys(nudgeTexts.medicine_question).sort(), Object.keys(view.nudge.entry).sort());
});

test("seeds: read-only, Demo, first conversation opens first; re-seed by version keeps own chats", () => {
  for (const id of PERSONA_IDS) {
    const chats = buildSeedChats(id, 1_000_000);
    assert.equal(chats[0].id, firstSeedChatId(id));
    assert.ok(chats.every((c) => c.readOnly && c.demo && c.seed));
    assert.ok(chats[0].updatedAt > chats[1].updatedAt);
  }
  const own = { id: "mine", updatedAt: 5, messages: [{ id: "u", role: "user", text: "hello" }] };
  const merged = mergeSeeds([...buildSeedChats("trisha", 1), own], "trisha", 2);
  assert.equal(merged.filter((c) => c.id === "mine").length, 1);
  assert.equal(merged.filter((c) => c.seed).length, personaDemos.trisha.length);
  assert.equal(needsReseed(null, 0), true);
  assert.equal(needsReseed([], DEMO_SEED_VERSION - 1), true);
  assert.equal(needsReseed([], DEMO_SEED_VERSION), false);
  assert.equal(needsReseed([], "garbage"), true);
});

test("chips: 'G9 · Survey n=430'; panel figures are only approved ones from data/nudgeTexts.js", () => {
  assert.deepEqual(chipsFor(["G9"], "en"), [{ id: "G9", label: "G9 · Survey n=430" }]);
  assert.deepEqual(chipsFor(["G9", "G99"], "bn"), [{ id: "G9", label: `G9 · ${SURVEY_TAG.bn}` }]);
  const nudgeSrc = readFileSync(new URL("../data/nudgeTexts.js", import.meta.url), "utf8");
  for (const [id, g] of Object.entries(guidelines)) {
    assert.ok(g.en && g.bn, id);
    if (g.figure) assert.ok(nudgeSrc.includes(g.figure.value), `${id} figure ${g.figure.value} is not approved`);
  }
  const src = readFileSync(new URL("../data/guidelines.js", import.meta.url), "utf8");
  for (const n of src.match(/\d+\.\d+%/g) ?? []) assert.ok(nudgeSrc.includes(n), n);
});
