// scripts/seed-demo-events.mjs
// Inserts ~300 FICTIONAL nudge events (synthetic: true) for the Insights demo.
// No real students, no real results. Only the allowed fields are written:
//   { sessionId, triggerId, action, createdAt, synthetic: true }
//
// Run:    node --env-file=.env.local scripts/seed-demo-events.mjs
// Clear:  node --env-file=.env.local scripts/seed-demo-events.mjs --clear
//         (--clear deletes ONLY documents with synthetic: true)

import { randomUUID } from "node:crypto";
import { getDb, closeDb, COLLECTION } from "../lib/mongodb.js";
import { TRIGGER_IDS } from "../lib/eventValidation.js";

const SESSIONS = 40;
const NUDGES_PER_SESSION = { min: 3, max: 5 }; // each nudge = 1 "shown" + maybe 1 choice
const DAYS = 14;

// Fictional choice mix per trigger (design assumption, NOT a finding).
const CHOICE_MIX = {
  direct_answer: { thanks: 0.35, not_now: 0.4, why: 0.15 },
  break: { thanks: 0.45, not_now: 0.35, why: 0.1 },
  personal_info: { thanks: 0.5, not_now: 0.2, why: 0.2 },
  support: { thanks: 0.4, not_now: 0.2, why: 0.25 },
  check_in: { thanks: 0.3, not_now: 0.45, why: 0.15 },
  direct_answer_repeat: { thanks: 0.3, not_now: 0.45, why: 0.15 },
  help_request: { thanks: 0.5, not_now: 0.15, why: 0.2 },
  emotional_reliance: { thanks: 0.3, not_now: 0.35, why: 0.25 },
  medicine_question: { thanks: 0.35, not_now: 0.3, why: 0.25 },
  diagnosis_request: { thanks: 0.35, not_now: 0.3, why: 0.25 },
};

// Small seeded PRNG so every run makes the same fictional data.
function mulberry32(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(400);
const pick = (list) => list[Math.floor(rand() * list.length)];

function pickChoice(triggerId) {
  const r = rand();
  let acc = 0;
  for (const [action, p] of Object.entries(CHOICE_MIX[triggerId])) {
    acc += p;
    if (r < acc) return action;
  }
  return null; // no button pressed
}

function buildEvents(now = Date.now()) {
  const events = [];
  for (let i = 0; i < SESSIONS; i++) {
    const sessionId = randomUUID();
    const sessionStart = now - rand() * DAYS * 24 * 60 * 60 * 1000;
    const nudges =
      NUDGES_PER_SESSION.min + Math.floor(rand() * (NUDGES_PER_SESSION.max - NUDGES_PER_SESSION.min + 1));
    for (let n = 0; n < nudges; n++) {
      const triggerId = pick(TRIGGER_IDS);
      const shownAt = Math.min(now, sessionStart + n * 8 * 60 * 1000 + rand() * 5 * 60 * 1000);
      events.push({ sessionId, triggerId, action: "shown", createdAt: new Date(shownAt), synthetic: true });
      const choice = pickChoice(triggerId);
      if (choice) {
        const at = Math.min(now, shownAt + 5000 + rand() * 60000);
        events.push({ sessionId, triggerId, action: choice, createdAt: new Date(at), synthetic: true });
      }
    }
  }
  return events;
}

function warn() {
  console.warn("WARNING: this script writes FICTIONAL demo events (synthetic: true).");
  console.warn("They are not real students and not real results.");
}

async function main() {
  warn();
  const db = await getDb();
  const col = db.collection(COLLECTION);

  if (process.argv.includes("--clear")) {
    const { deletedCount } = await col.deleteMany({ synthetic: true });
    console.log(`Deleted ${deletedCount} synthetic events. Opt-in events were not touched.`);
    return;
  }

  const events = buildEvents();
  const { insertedCount } = await col.insertMany(events);
  console.log(`Inserted ${insertedCount} fictional events across ${SESSIONS} fake sessions (last ${DAYS} days).`);
  console.log("Note: events older than 90 days are removed automatically by the TTL index.");
}

main()
  .catch((err) => {
    console.error(`Seed failed: ${err?.name ?? "Error"}: ${err?.message ?? ""}`);
    process.exitCode = 1;
  })
  .finally(closeDb);
