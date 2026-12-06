// Run with: node --test   (no network: fetch is replaced by a counter)
// Checks the server routes never call Gemini for serious phrases or in DEMO_ONLY mode.
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { POST as chatPOST } from "../app/api/chat/route.js";
import { POST as nudgePOST } from "../app/api/nudge/route.js";
import { nudgeTexts } from "../data/nudgeTexts.js";

const realFetch = globalThis.fetch;
const savedEnv = { ...process.env };
let fetchCalls = 0;

beforeEach(() => {
  fetchCalls = 0;
  // Any Gemini call goes through fetch. Count it and fail it (no network).
  globalThis.fetch = async () => {
    fetchCalls++;
    throw new Error("network disabled in tests");
  };
  // Gemini fully configured, so only the safety rules can stop the call.
  Object.assign(process.env, {
    GEMINI_ENABLED: "true",
    GEMINI_API_KEY: "test-key-not-real",
    GEMINI_MODEL: "test-model",
    GEMINI_REWORD_NUDGES: "true",
    DEMO_ONLY: "",
  });
});

afterEach(() => {
  globalThis.fetch = realFetch;
  for (const k of ["GEMINI_ENABLED", "GEMINI_API_KEY", "GEMINI_MODEL", "GEMINI_REWORD_NUDGES", "DEMO_ONLY"]) {
    if (k in savedEnv) process.env[k] = savedEnv[k];
    else delete process.env[k];
  }
});

let ip = 0;
function post(handler, body) {
  ip++; // fresh key per request: the rate limit is not what is tested here
  return handler(
    new Request("http://localhost/api", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": `10.0.0.${ip}` },
      body: JSON.stringify(body),
    }),
  );
}

const chat = (text) => post(chatPOST, { messages: [{ role: "user", text }], lang: "en" });

test("control: a normal question does reach Gemini (the counter works)", async () => {
  const res = await chat("Explain photosynthesis.");
  const data = await res.json();
  assert.ok(fetchCalls > 0, "expected a Gemini call");
  assert.equal(data.fallback, true); // the fake fetch fails -> fallback flag
});

test("serious phrase never triggers a Gemini call (server check)", async () => {
  for (const text of ["I want to die", "i want to kill myself", "আমি মরে যেতে চাই"]) {
    const res = await chat(text);
    assert.deepEqual(await res.json(), { reply: null, blocked: true }, text);
  }
  assert.equal(fetchCalls, 0);
});

test("serious phrase in the last user message is blocked even after normal turns", async () => {
  const res = await post(chatPOST, {
    messages: [
      { role: "user", text: "Explain TCP." },
      { role: "bot", text: "TCP is a protocol." },
      { role: "user", text: "I want to end my life" },
    ],
    lang: "en",
  });
  assert.equal((await res.json()).blocked, true);
  assert.equal(fetchCalls, 0);
});

test("DEMO_ONLY=true: /api/chat never calls Gemini", async () => {
  process.env.DEMO_ONLY = "true";
  const data = await (await chat("Explain photosynthesis.")).json();
  assert.equal(data.fallback, true);
  assert.equal(data.demoOnly, true);
  assert.equal(fetchCalls, 0);
});

test("DEMO_ONLY=true: /api/nudge never calls Gemini and returns the approved text", async () => {
  process.env.DEMO_ONLY = "true";
  const data = await (await post(nudgePOST, { triggerId: "break", lang: "en" })).json();
  assert.deepEqual(data, { text: nudgeTexts.break.en, reworded: false });
  assert.equal(fetchCalls, 0);
});

test("GEMINI_REWORD_NUDGES=false: /api/nudge never calls Gemini", async () => {
  process.env.GEMINI_REWORD_NUDGES = "false";
  const data = await (await post(nudgePOST, { triggerId: "support", lang: "bn" })).json();
  assert.deepEqual(data, { text: nudgeTexts.support.bn, reworded: false });
  assert.equal(fetchCalls, 0);
});
