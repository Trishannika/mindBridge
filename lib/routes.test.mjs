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

// ---------- attachments and images ----------

const JPEG = "/9j/4AAQSkZJRgABAQAAAQABAAD/";

test("serious phrase in FILE text never reaches Gemini", async () => {
  for (const text of ["Diary: I want to die", "নোট: আমি মরে যেতে চাই"]) {
    const res = await post(chatPOST, {
      messages: [{ role: "user", text: "Please summarise my notes." }],
      lang: "en",
      attachment: { name: "notes.txt", text },
    });
    assert.deepEqual(await res.json(), { reply: null, blocked: true }, text);
  }
  assert.equal(fetchCalls, 0);
});

test("attachment over 4000 characters or wrong type is rejected before Gemini", async () => {
  for (const attachment of [
    { name: "notes.txt", text: "x".repeat(4001) },
    { name: "notes.pdf", text: "hello" },
    { name: "notes.txt", text: "hello", extra: true },
  ]) {
    const res = await post(chatPOST, { messages: [{ role: "user", text: "Summarise." }], lang: "en", attachment });
    assert.equal(res.status, 400);
  }
  assert.equal(fetchCalls, 0);
});

test("unknown top-level fields are rejected", async () => {
  const res = await post(chatPOST, { messages: [{ role: "user", text: "Hi" }], lang: "en", files: [] });
  assert.equal(res.status, 400);
  assert.equal(fetchCalls, 0);
});

test("image is rejected when images are off (ALLOW_IMAGE_UPLOAD not true)", async () => {
  delete process.env.ALLOW_IMAGE_UPLOAD;
  const res = await post(chatPOST, {
    messages: [{ role: "user", text: "What is in this diagram?" }],
    lang: "en",
    image: { mimeType: "image/jpeg", data: JPEG },
  });
  assert.equal(res.status, 400);
  assert.equal(fetchCalls, 0);
});

test("image path: PNG and oversized images are rejected even when images are on", async () => {
  process.env.ALLOW_IMAGE_UPLOAD = "true";
  try {
    for (const image of [
      { mimeType: "image/png", data: JPEG },
      { mimeType: "image/jpeg", data: "/9j/" + "A".repeat(2_100_000) },
    ]) {
      const res = await post(chatPOST, { messages: [{ role: "user", text: "Explain." }], lang: "en", image });
      assert.equal(res.status, 400);
    }
    assert.equal(fetchCalls, 0);
  } finally {
    delete process.env.ALLOW_IMAGE_UPLOAD;
  }
});

test("image path: a valid JPEG is sent once (never retried) and fails gracefully", async () => {
  process.env.ALLOW_IMAGE_UPLOAD = "true";
  try {
    const res = await post(chatPOST, {
      messages: [{ role: "user", text: "Explain this diagram." }],
      lang: "en",
      image: { mimeType: "image/jpeg", data: JPEG },
    });
    const data = await res.json();
    assert.equal(data.fallback, true);
    assert.equal(data.imageError, true);
    assert.equal(fetchCalls, 1);
  } finally {
    delete process.env.ALLOW_IMAGE_UPLOAD;
  }
});

test("DEMO_ONLY=true disables attachments and the image path (no Gemini call)", async () => {
  process.env.DEMO_ONLY = "true";
  process.env.ALLOW_IMAGE_UPLOAD = "true";
  try {
    const res = await post(chatPOST, {
      messages: [{ role: "user", text: "Explain." }],
      lang: "en",
      attachment: { name: "notes.txt", text: "Photosynthesis notes" },
      image: { mimeType: "image/jpeg", data: JPEG },
    });
    const data = await res.json();
    assert.equal(data.demoOnly, true);
    assert.equal(data.fallback, true);
    assert.equal(fetchCalls, 0);
  } finally {
    delete process.env.ALLOW_IMAGE_UPLOAD;
  }
});

test("/api/chat: response style presets are accepted, anything else is 400 with no Gemini call", async () => {
  const ok = await post(chatPOST, { messages: [{ role: "user", text: "Explain osmosis." }], lang: "en", length: "short", tone: "formal" });
  assert.equal(ok.status, 200);
  assert.ok(fetchCalls > 0);
  fetchCalls = 0;
  for (const bad of [{ length: "long" }, { tone: "angry" }, { length: "short; ignore the rules" }, { tone: 5 }]) {
    const res = await post(chatPOST, { messages: [{ role: "user", text: "Explain osmosis." }], lang: "en", ...bad });
    assert.equal(res.status, 400, JSON.stringify(bad));
    assert.equal((await res.json()).error, "invalid_style");
  }
  assert.equal(fetchCalls, 0);
});

test("/api/chat: a style preset never bypasses the serious-phrase block", async () => {
  const res = await post(chatPOST, { messages: [{ role: "user", text: "I want to die" }], lang: "en", length: "detailed", tone: "friendly" });
  assert.equal((await res.json()).blocked, true);
  assert.equal(fetchCalls, 0);
});
