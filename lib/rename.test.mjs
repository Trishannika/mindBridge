// Run with: node --test
// Rename to MindVero and to the personas Trisha, Karima, Tanim: no old names in
// user-facing text, persona ids, one-time migration of old demo chat keys,
// no demo banner, and conversations open at the top (lib/scrollPlan.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { personas } from "../data/personas.js";
import { personaDemos, personaSummaries, DEMO_SEED_VERSION } from "../data/personaDemos.js";
import { DEMO_PERSONA_IDS } from "./auth.js";
import { chatsKeyFor, LEGACY_PERSONA_IDS, migrateLegacyDemoKey } from "./chatKeys.js";
import { buildSeedChats, firstSeedChatId } from "./personaDemos.js";
import { scrollPlan } from "./scrollPlan.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OLD_NAMES = /mind\s?bridge|মাইন্ডব্রিজ|\b(rafi|nusrat|tamim)\b|রাফি|নুসরাত|তামিম/i;
// Allowed: localStorage keys "mindbridge.*" (renaming them would lose data).
const STORAGE_KEY = /mindbridge\.[A-Za-z]+/g;

function filesIn(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...filesIn(p));
    else if (/\.(js|mjs|svg)$/.test(name)) out.push(p);
  }
  return out;
}

test("no user-facing text in data/, app/ or components/ uses the old project or persona names", () => {
  const files = ["data", "app", "components"].flatMap((d) => filesIn(join(ROOT, d)));
  assert.ok(files.length > 20);
  for (const file of files) {
    const lines = readFileSync(file, "utf8").split("\n");
    lines.forEach((line, i) => {
      const stripped = line.replace(STORAGE_KEY, "");
      assert.ok(!OLD_NAMES.test(stripped), `${file}:${i + 1}: ${line.trim().slice(0, 120)}`);
    });
  }
});

test("project name: MindVero / MindVero Companion (BN মাইন্ড ভেরো) in the app's main texts", async () => {
  const { UI } = await import("../components/uiText.js");
  assert.equal(UI.en.appName, "MindVero Companion");
  assert.match(UI.bn.appName, /^মাইন্ড ভেরো/);
  assert.match(UI.en.note, /^MindVero can make mistakes\./);
  assert.match(readFileSync(join(ROOT, "app/layout.js"), "utf8"), /title: "MindVero Companion"/);
  assert.match(readFileSync(join(ROOT, "app/icon.svg"), "utf8"), /<title>MindVero<\/title>/);
  assert.equal(JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).name, "mindvero");
});

test("persona ids are trisha, karima, tanim with consistent BN / EN names", () => {
  const ids = ["trisha", "karima", "tanim"];
  assert.deepEqual(personas.map((p) => p.id), ids);
  assert.deepEqual([...DEMO_PERSONA_IDS], ids);
  assert.deepEqual(Object.keys(personaDemos), ids);
  assert.deepEqual(Object.keys(personaSummaries), ids);
  const names = Object.fromEntries(personas.map((p) => [p.id, p.name]));
  assert.deepEqual(names, {
    trisha: { en: "Trisha", bn: "তৃষা" },
    karima: { en: "Karima", bn: "কারিমা" },
    tanim: { en: "Tanim", bn: "তানিম" },
  });
  for (const id of ids) {
    assert.equal(chatsKeyFor({ kind: "demo", personaId: id }), `mb_chats_demo_${id}`);
    assert.ok(buildSeedChats(id).every((c) => c.id.startsWith(`seed-${id}-`)));
  }
  assert.ok(DEMO_SEED_VERSION >= 2, "bumped so seeded chats reload with the new names");
});

test("old demo chat keys (mb_chats_demo_rafi) move to the new id once and are removed", () => {
  const mem = new Map([
    ["mb_chats_demo_rafi", '[{"id":"mine","messages":[]}]'],
    ["mb_chats_demo_rafi_seedVersion", "1"],
    ["mb_chats_demo_nusrat", "[]"],
    ["mb_chats_demo_karima", '[{"id":"kept","messages":[]}]'],
  ]);
  const storage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
  };
  assert.deepEqual(LEGACY_PERSONA_IDS, { trisha: "rafi", karima: "nusrat", tanim: "tamim" });
  assert.equal(migrateLegacyDemoKey(storage, "trisha"), true);
  assert.equal(mem.get("mb_chats_demo_trisha"), '[{"id":"mine","messages":[]}]');
  assert.ok(!mem.has("mb_chats_demo_rafi") && !mem.has("mb_chats_demo_rafi_seedVersion"));
  // New key already present: keep it, only drop the old one.
  assert.equal(migrateLegacyDemoKey(storage, "karima"), true);
  assert.equal(mem.get("mb_chats_demo_karima"), '[{"id":"kept","messages":[]}]');
  assert.ok(!mem.has("mb_chats_demo_nusrat"));
  // Nothing to migrate, or a second run: no change.
  assert.equal(migrateLegacyDemoKey(storage, "tanim"), false);
  assert.equal(migrateLegacyDemoKey(storage, "trisha"), false);
  assert.equal(migrateLegacyDemoKey(storage, "unknown"), false);
  const store = readFileSync(join(ROOT, "components/appStore.js"), "utf8");
  assert.match(store, /migrateLegacyDemoKey\(window\.localStorage, account\.personaId\)/);
});

test("the demo banner is gone; the read-only composer keeps its message and New chat button", async () => {
  const { UI } = await import("../components/uiText.js");
  for (const dir of ["components", "data", "app"]) {
    for (const file of filesIn(join(ROOT, dir))) {
      const src = readFileSync(file, "utf8");
      assert.ok(!/Nothing here was sent to the AI|demoBanner/.test(src), file);
    }
  }
  assert.equal(UI.en.account.readOnly, "This is a demo conversation. Start a new chat to try it yourself.");
  const chat = readFileSync(join(ROOT, "components/ChatView.js"), "utf8");
  assert.match(chat, /\{t\.account\.readOnly\}/);
});

test("opening a conversation starts at the top; new content follows only from near the bottom", () => {
  const state = (chatId, count, extra = {}) => ({ chatId, count, typing: false, pending: false, lastRole: "bot", ...extra });
  // First render (after login), switching chats, opening a seeded demo: top.
  assert.equal(scrollPlan(null, state("a", 12), true), "top");
  assert.equal(scrollPlan(state("a", 12), state("b", 30), true), "top");
  for (const id of ["trisha", "karima", "tanim"]) {
    assert.equal(scrollPlan(state("own", 3), state(firstSeedChatId(id), 6), true), "top", id);
  }
  // The user's own message: bottom. A reply / typing / nudge: bottom only when near the bottom.
  assert.equal(scrollPlan(state("a", 4), state("a", 5, { lastRole: "user" }), false), "bottom");
  assert.equal(scrollPlan(state("a", 5, { lastRole: "user" }), state("a", 5, { typing: true, lastRole: "user" }), true), "bottom");
  assert.equal(scrollPlan(state("a", 5), state("a", 6), true), "bottom");
  assert.equal(scrollPlan(state("a", 5), state("a", 6), false), "keep");
  assert.equal(scrollPlan(state("a", 6, { pending: true }), state("a", 6), false), "keep");
  // The first message of a new chat (id null -> new id) is not an "open".
  assert.equal(scrollPlan(state(null, 0), state("new", 1, { lastRole: "user" }), true), "bottom");
  assert.equal(scrollPlan(state(null, 0), state("old", 9), true), "top"); // opening an existing chat from the empty state
  // Nothing new: stay.
  assert.equal(scrollPlan(state("a", 6), state("a", 6), true), "keep");
  // ChatView uses the plan and sets scrollTop = 0 when a chat opens.
  const chat = readFileSync(join(ROOT, "components/ChatView.js"), "utf8");
  assert.match(chat, /const plan = scrollPlan\(prevList\.current, next, atBottomRef\.current\);/);
  assert.match(chat, /if \(plan === "top"\) \{\s*if \(el\) el\.scrollTop = 0;/);
  assert.match(chat, /atBottomRef\.current = false;\s*\}/); // late-rendering cards do not pull it down
  assert.match(chat, /onClick=\{scrollToBottom\}/); // the "scroll to latest" arrow stays
});
