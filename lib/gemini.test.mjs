// Run with: node --test   (no network: only pure helpers are tested)
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  trimHistory,
  buildContents,
  filterReply,
  lastUserMessageIsSerious,
  validateChatBody,
  validateNudgeOutput,
  buildNudgePrompt,
  geminiConfig,
  errorStatus,
  MAX_CHARS,
} from "./gemini.js";
import { createRateLimiter } from "./rateLimit.js";
import { nudgeTexts } from "../data/nudgeTexts.js";

const msg = (role, text) => ({ role, text });

test("trimHistory keeps the last 10 messages", () => {
  const list = Array.from({ length: 15 }, (_, i) => msg(i % 2 ? "bot" : "user", `m${i}`));
  const out = trimHistory(list);
  assert.equal(out.length, 10);
  assert.equal(out[0].text, "m5");
  assert.equal(out[9].text, "m14");
});

test("trimHistory caps each message at 1000 characters", () => {
  const out = trimHistory([msg("user", "a".repeat(5000))]);
  assert.equal(out[0].text.length, MAX_CHARS);
});

test("buildContents sanitizes: a phone number never appears in contents", () => {
  const contents = buildContents([
    msg("user", "my number is 01712345678 and +8801812345678"),
    msg("bot", "ok"),
    msg("user", "email me at a.b@example.com"),
  ]);
  const json = JSON.stringify(contents);
  assert.ok(!json.includes("01712345678"));
  assert.ok(!json.includes("8801812345678"));
  assert.ok(!json.includes("a.b@example.com"));
  assert.ok(json.includes("[phone]"));
  assert.ok(json.includes("[email]"));
});

test("buildContents maps roles and starts with a user turn", () => {
  const contents = buildContents([msg("bot", "hi"), msg("user", "q1"), msg("user", "q2"), msg("bot", "a")]);
  assert.deepEqual(contents, [
    { role: "user", parts: [{ text: "q1" }, { text: "q2" }] },
    { role: "model", parts: [{ text: "a" }] },
  ]);
});

test("filterReply drops medicine words and empty replies", () => {
  for (const text of ["Take a paracetamol tablet.", "The usual dose is 5 mg.", "An antidepressant may help.", "একটা ওষুধ খাও", "ট্যাবলেট নাও", "", "   ", null]) {
    assert.equal(filterReply(text), null, String(text));
  }
  assert.equal(filterReply("  Photosynthesis makes glucose.  "), "Photosynthesis makes glucose.");
  assert.equal(filterReply("Supplementary angles add up to 180°."), "Supplementary angles add up to 180°.");
});

test("serious phrase in the last user message blocks Gemini", () => {
  assert.equal(lastUserMessageIsSerious([msg("user", "I want to die")]), true);
  assert.equal(lastUserMessageIsSerious([msg("user", "আমি মরে যেতে চাই"), msg("bot", "...")]), true);
  assert.equal(lastUserMessageIsSerious([msg("user", "I want to die"), msg("bot", "x"), msg("user", "explain TCP")]), false);
  assert.equal(lastUserMessageIsSerious([msg("user", "explain TCP")]), false);
});

test("validateChatBody accepts good input and rejects bad input", () => {
  const ok = validateChatBody({ messages: [msg("user", "hi")], lang: "bn" });
  assert.equal(ok.ok, true);
  assert.equal(ok.lang, "bn");
  const bad = [
    null,
    {},
    { messages: "hi" },
    { messages: [] },
    { messages: Array.from({ length: 11 }, () => msg("user", "x")) },
    { messages: [msg("system", "x")] },
    { messages: [msg("user", "")] },
    { messages: [msg("user", "a".repeat(1001))] },
    { messages: [msg("user", "q"), msg("bot", "a")] },
  ];
  for (const body of bad) assert.equal(validateChatBody(body).ok, false, JSON.stringify(body)?.slice(0, 60));
});

test("nudge prompt contains only the approved text, no chat text", () => {
  const prompt = buildNudgePrompt(nudgeTexts.break.en, "en");
  assert.ok(prompt.includes(nudgeTexts.break.en));
  assert.ok(buildNudgePrompt(nudgeTexts.break.bn, "bn").includes("Bangla"));
});

test("validateNudgeOutput: length, banned words, quotes", () => {
  assert.equal(validateNudgeOutput('"Maybe take a short pause?"'), "Maybe take a short pause?");
  assert.equal(validateNudgeOutput("a".repeat(200)), null);
  assert.equal(validateNudgeOutput(""), null);
  assert.equal(validateNudgeOutput(null), null);
  assert.equal(validateNudgeOutput("You seem depressed, take a break."), null);
  assert.equal(validateNudgeOutput("A tablet might help."), null);
  assert.equal(validateNudgeOutput("line one\nline two"), null);
});

test("geminiConfig: disabled unless enabled flag, key and model are all set", () => {
  assert.equal(geminiConfig({}).enabled, false);
  assert.equal(geminiConfig({ GEMINI_ENABLED: "true", GEMINI_API_KEY: "k" }).enabled, false);
  assert.equal(geminiConfig({ GEMINI_ENABLED: "false", GEMINI_API_KEY: "k", GEMINI_MODEL: "m" }).enabled, false);
  assert.equal(geminiConfig({ GEMINI_ENABLED: "true", GEMINI_API_KEY: "k", GEMINI_MODEL: "m" }).enabled, true);
  assert.equal(geminiConfig({}).rewordNudges, true);
  assert.equal(geminiConfig({ GEMINI_REWORD_NUDGES: "false" }).rewordNudges, false);
});

test("errorStatus returns only a status, never the message", () => {
  assert.equal(errorStatus({ status: 429, message: "secret prompt text" }), 429);
  assert.equal(errorStatus({ name: "AbortError" }), "timeout");
  assert.equal(errorStatus(new Error("contains text")), "unknown");
});

test("rate limiter: 20 per minute per key", () => {
  const allow = createRateLimiter({ limit: 20, windowMs: 60000 });
  for (let i = 0; i < 20; i++) assert.equal(allow("ip1", 1000), true);
  assert.equal(allow("ip1", 1000), false);
  assert.equal(allow("ip2", 1000), true);
  assert.equal(allow("ip1", 61000), true);
});
