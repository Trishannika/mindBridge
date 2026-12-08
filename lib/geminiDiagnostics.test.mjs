// Run with: node --test   (no network: Gemini is mocked)
// Gemini consistency and diagnostics (local vs Vercel):
// - lib/geminiConfig.js defaults give the full-length config with empty env,
// - a missing style is Balanced and the style line is always sent,
// - a fallback model keeps the same style and budget,
// - empty / MAX_TOKENS / too short replies get exactly ONE retry,
// - 429 moves to the next model, a timeout gives the fallback,
// - failed requests do not use up a limit,
// - logs, responses and the config summary never contain the key or message text.
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  REASON_CODES,
  buildSystemInstruction,
  callGemini,
  checkGemini,
  classifyError,
  failureLogLine,
  generate,
  minWordsFor,
} from "./gemini.js";
import {
  DEFAULTS,
  cleanEnv,
  configSummaryLine,
  geminiConfig,
  logConfigSummaryOnce,
  modelChain,
  resetConfigSummaryForTests,
} from "./geminiConfig.js";
import { DEFAULT_STYLE, styleInstruction } from "./responseStyle.js";
import { createRateLimiter } from "./rateLimit.js";
import { FALLBACK_REPLY, fallbackReason, getReply } from "./chatProvider.js";
import { SESSION_COOKIE, createSession } from "./auth.js";
import { POST as chatPOST, maxDuration } from "../app/api/chat/route.js";
import { GET as checkGET } from "../app/api/gemini-check/route.js";

process.env.AUTH_SECRET = "test-secret-for-node-test-only-0123456789";
const { token: TEST_TOKEN } = await createSession({ demo: true, personaId: "trisha" });

const KEY = "AIzaTEST-secret-key-do-not-leak-123";
const QUESTION = "explain node.js";
const ENV = { GEMINI_ENABLED: "true", GEMINI_API_KEY: KEY, GEMINI_MODEL: "model-a", GEMINI_MODELS: "", DEMO_ONLY: "" };
const ENV_KEYS = [
  "GEMINI_ENABLED",
  "GEMINI_API_KEY",
  "GEMINI_MODEL",
  "GEMINI_MODELS",
  "DEMO_ONLY",
  "GEMINI_CHAT_RATE_LIMIT",
  "GEMINI_CHECK_RATE_LIMIT",
  "GEMINI_TIMEOUT_MS",
];
const messages = [{ role: "user", text: QUESTION }];

// ---------- helpers ----------

const words = (n) => Array.from({ length: n }, (_, i) => `word${i}`).join(" ") + ".";
const LONG = `**Node.js** runs JavaScript on the server. ${words(150)}`;

/** API-style error whose body echoes the prompt and the key (worst case). */
function apiError(status, word) {
  const e = new Error(`{"error":{"code":${status},"status":"${word}","message":"${QUESTION} key=${KEY}"}}`);
  e.status = status;
  return e;
}

const reply = (text, finishReason = "STOP") => ({ text, candidates: [{ finishReason, content: { parts: [{ text }] } }] });

/** Fake SDK client: each call takes the next step (Error -> throw, function -> call, else resolve). */
function fakeClient(steps, seen = []) {
  let i = 0;
  return async (apiKey) => ({
    models: {
      generateContent: async ({ model, config }) => {
        seen.push({ apiKey, model, maxOutputTokens: config.maxOutputTokens, thinking: config.thinkingConfig?.thinkingLevel, system: config.systemInstruction });
        const step = steps[Math.min(i++, steps.length - 1)];
        if (step instanceof Error) throw step;
        if (typeof step === "function") return step(config);
        return step;
      },
    },
  });
}

let logs = [];
const realWarn = console.warn;
const realError = console.error;
const realInfo = console.info;
const realFetch = globalThis.fetch;
const savedEnv = { ...process.env };

beforeEach(() => {
  logs = [];
  console.warn = (...a) => logs.push(a.join(" "));
  console.error = (...a) => logs.push(a.join(" "));
  console.info = (...a) => logs.push(a.join(" "));
});

afterEach(() => {
  console.warn = realWarn;
  console.error = realError;
  console.info = realInfo;
  globalThis.fetch = realFetch;
  for (const k of ENV_KEYS) {
    if (k in savedEnv) process.env[k] = savedEnv[k];
    else delete process.env[k];
  }
});

function assertClean(value, label) {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  assert.ok(!text.includes(KEY), `${label}: contains the key`);
  assert.ok(!text.includes("AIza"), `${label}: contains a key prefix`);
  assert.ok(!text.includes(QUESTION), `${label}: contains message text`);
}

const FAIL_LINE = /^\[gemini\] reason=([a-z_]+) status=(\d{3}|none) model=([A-Za-z0-9._\-/]+)$/;
const OK_LINE = /^\[gemini\] answered status=200 model=([A-Za-z0-9._\-/]+) attempts=\d+$/;
const CONFIG_LINE = /^\[gemini\] config /;

function assertLogsClean() {
  for (const line of logs) {
    assert.ok(FAIL_LINE.test(line) || OK_LINE.test(line) || CONFIG_LINE.test(line), `log format: ${line}`);
    assertClean(line, "log");
  }
}

// ---------- config: one source of truth ----------

test("defaults: empty env gives the full-length config", () => {
  const c = geminiConfig({});
  assert.equal(c.maxOutputTokens, 1200);
  assert.equal(c.retryMaxOutputTokens, 2000);
  assert.equal(c.timeoutMs, 40000);
  assert.equal(c.thinkingLevel, "LOW");
  assert.equal(c.styleDefault, "balanced");
  assert.deepEqual(c.minWords, { short: 40, balanced: 120, detailed: 200 });
  assert.equal(c.chatRateLimitPerMinute, 20);
  assert.equal(c.checkRateLimitPerHour, 3);
  assert.deepEqual(DEFAULTS.minWords, c.minWords);
});

test("defaults: empty or invalid env values never give a shorter mode", () => {
  const c = geminiConfig({
    GEMINI_MAX_OUTPUT_TOKENS: "",
    GEMINI_RETRY_MAX_OUTPUT_TOKENS: "abc",
    GEMINI_TIMEOUT_MS: "99999999",
    GEMINI_THINKING_LEVEL: "none",
    GEMINI_MIN_WORDS_BALANCED: "-5",
  });
  assert.equal(c.maxOutputTokens, 1200);
  assert.equal(c.retryMaxOutputTokens, 2000);
  assert.equal(c.timeoutMs, 40000);
  assert.equal(c.thinkingLevel, "LOW");
  assert.equal(c.minWords.balanced, 120);
  // The retry budget is never below the first budget.
  assert.equal(geminiConfig({ GEMINI_MAX_OUTPUT_TOKENS: "3000" }).retryMaxOutputTokens, 3000);
  // Explicit, valid values are used (and shown in the summary).
  assert.equal(geminiConfig({ GEMINI_MAX_OUTPUT_TOKENS: ' "1500" ' }).maxOutputTokens, 1500);
  assert.equal(geminiConfig({ GEMINI_THINKING_LEVEL: "minimal" }).thinkingLevel, "MINIMAL");
});

test("config: model names trimmed of spaces and quotes; GEMINI_MODELS adds the chain", () => {
  assert.equal(cleanEnv(`  "gemini-x"  `), "gemini-x");
  assert.equal(geminiConfig({ ...ENV, GEMINI_MODEL: ` "model-a" ` }).model, "model-a");
  assert.deepEqual(modelChain({ GEMINI_MODEL: "model-a", GEMINI_MODELS: ` model-b , "model-a", models/model-c,, ` }), [
    "model-a",
    "model-b",
    "model-c",
  ]);
  assert.equal(geminiConfig({ ...ENV, GEMINI_ENABLED: ' "true" ' }).enabled, true);
});

test("config reasons: not_enabled, no_key; env read per call", () => {
  assert.equal(geminiConfig({ ...ENV, GEMINI_ENABLED: "" }).reason, "not_enabled");
  assert.equal(geminiConfig({ ...ENV, DEMO_ONLY: "true" }).reason, "not_enabled");
  assert.equal(geminiConfig({ ...ENV, GEMINI_API_KEY: "  " }).reason, "no_key");
  assert.equal(geminiConfig({ ...ENV, GEMINI_MODEL: "" }).reason, "model_not_found");
  process.env.GEMINI_ENABLED = "false";
  assert.equal(geminiConfig().reason, "not_enabled");
  Object.assign(process.env, ENV);
  assert.equal(geminiConfig().enabled, true);
});

test("Vercel: /api/chat maxDuration 60 s, Gemini timeout 40 s (below it)", () => {
  assert.equal(maxDuration, 60);
  assert.ok(geminiConfig({}).timeoutMs < maxDuration * 1000);
});

test("config summary: once per cold start, no secrets", () => {
  const line = configSummaryLine(geminiConfig({ ...ENV, GEMINI_MODELS: "model-b" }));
  assert.match(line, /^\[gemini\] config enabled=true /);
  assert.ok(line.includes("models=model-a,model-b"));
  assert.ok(line.includes("maxOutputTokens=1200"));
  assert.ok(line.includes("timeoutMs=40000"));
  assert.ok(line.includes("thinking=LOW"));
  assert.ok(line.includes("styleDefault=balanced"));
  assert.ok(line.includes("key=set"));
  assertClean(line, "summary");
  assert.ok(configSummaryLine(geminiConfig({})).includes("key=missing"));

  resetConfigSummaryForTests();
  const printed = [];
  assert.equal(logConfigSummaryOnce(geminiConfig(ENV), (l) => printed.push(l)), true);
  assert.equal(logConfigSummaryOnce(geminiConfig(ENV), (l) => printed.push(l)), false);
  assert.equal(printed.length, 1);
  assertClean(printed[0], "summary");
});

// ---------- style ----------

test("style: a missing or invalid style gives Balanced, and the style line is always sent", async () => {
  const balanced = styleInstruction(DEFAULT_STYLE);
  assert.equal(DEFAULT_STYLE.length, "balanced");
  assert.ok(buildSystemInstruction({}).includes(balanced));
  assert.ok(buildSystemInstruction({ style: { length: "huge" } }).includes(balanced));

  const seen = [];
  await callGemini({ messages, env: ENV, client: fakeClient([reply(LONG)], seen) });
  assert.ok(seen[0].system.includes(balanced));

  // Browser: the style is sent on every request, Balanced when nothing is stored.
  const bodies = [];
  globalThis.fetch = async (_url, init) => {
    bodies.push(JSON.parse(init.body));
    return Response.json({ reply: "ok" });
  };
  await getReply(messages, "en", {});
  await getReply(messages, "en", { style: { length: "detailed", tone: "formal" } });
  await getReply(messages, "en", { style: { length: "x" } });
  assert.deepEqual(
    bodies.map((b) => [b.length, b.tone]),
    [
      ["balanced", "friendly"],
      ["detailed", "formal"],
      ["balanced", "friendly"],
    ],
  );
});

test("minWordsFor: style minimum for a normal study question, 0 otherwise", () => {
  const config = geminiConfig({});
  assert.equal(minWordsFor({ messages, style: null, config }), 120);
  assert.equal(minWordsFor({ messages, style: { length: "short" }, config }), 40);
  assert.equal(minWordsFor({ messages, style: { length: "detailed" }, config }), 200);
  assert.equal(minWordsFor({ messages: [{ role: "user", text: "thanks" }], style: null, config }), 0);
  assert.equal(minWordsFor({ messages, style: null, image: true, config }), 0);
});

// ---------- no silent downgrade ----------

test("fallback model keeps the same style instruction and token budget; the answering model is logged", async () => {
  const env = { ...ENV, GEMINI_MODELS: "model-b" };
  const seen = [];
  const out = await callGemini({
    messages,
    style: { length: "detailed", tone: "formal" },
    env,
    client: fakeClient([apiError(503, "UNAVAILABLE"), reply(LONG.repeat(2))], seen),
  });
  assert.equal(out.reason, null);
  assert.equal(out.model, "model-b");
  assert.deepEqual(seen.map((s) => s.model), ["model-a", "model-b"]);
  assert.equal(seen[0].system, seen[1].system);
  assert.equal(seen[0].maxOutputTokens, 1200);
  assert.equal(seen[1].maxOutputTokens, 1200);
  assert.equal(seen[0].thinking, seen[1].thinking);
  assert.ok(logs.includes("[gemini] answered status=200 model=model-b attempts=2"));
  assertLogsClean();
});

// ---------- truncated, empty or short replies ----------

test("MAX_TOKENS triggers exactly one retry with the larger budget", async () => {
  const seen = [];
  const out = await callGemini({
    messages,
    env: ENV,
    client: fakeClient([reply(`${words(80)} And then`, "MAX_TOKENS"), reply(LONG)], seen),
  });
  assert.equal(seen.length, 2);
  assert.deepEqual(seen.map((s) => s.maxOutputTokens), [1200, 2000]);
  assert.equal(seen[1].thinking, "LOW");
  assert.equal(seen[1].model, "model-a");
  assert.equal(out.reason, null);
  assert.equal(out.text, LONG);
  assertLogsClean();
});

test("an empty reply triggers exactly one retry; still empty -> fallback (never blank), reason short_reply", async () => {
  let seen = [];
  let out = await callGemini({ messages, env: ENV, client: fakeClient([reply("", "MAX_TOKENS"), reply(LONG)], seen) });
  assert.equal(seen.length, 2);
  assert.equal(out.text, LONG);

  seen = [];
  out = await callGemini({ messages, env: ENV, client: fakeClient([reply(""), reply("")], seen) });
  assert.equal(seen.length, 2, "exactly one retry");
  assert.equal(out.text, null);
  assert.equal(out.reason, "short_reply");
  assert.ok(logs.some((l) => l === "[gemini] reason=short_reply status=200 model=model-a"));
  assertLogsClean();
});

test("a too short reply is retried once; still short -> the longer text is returned with short_reply", async () => {
  const seen = [];
  const first = words(30);
  const second = words(60);
  const out = await callGemini({ messages, env: ENV, client: fakeClient([reply(first), reply(second), reply(LONG)], seen) });
  assert.equal(seen.length, 2, "exactly one retry");
  assert.equal(out.text, second);
  assert.equal(out.reason, "short_reply");
  assert.ok(logs.includes("[gemini] reason=short_reply status=200 model=model-a"));
  // The reason is in the log only: the text is unchanged.
  assert.ok(!out.text.includes("short_reply"));
  assertLogsClean();
});

test("Short style: 40 words is enough (no retry)", async () => {
  const seen = [];
  const out = await callGemini({ messages, style: { length: "short" }, env: ENV, client: fakeClient([reply(words(45))], seen) });
  assert.equal(seen.length, 1);
  assert.equal(out.reason, null);
});

test("a failed length retry keeps the first complete reply (never a blank)", async () => {
  const first = words(50);
  const out = await callGemini({ messages, env: ENV, client: fakeClient([reply(first), apiError(503, "UNAVAILABLE")]) });
  assert.equal(out.text, first);
  assert.equal(out.reason, "short_reply");
});

// ---------- quota, timeouts, classification ----------

test("429 moves to the next model; all models 429 -> quota", async () => {
  const env = { ...ENV, GEMINI_MODELS: "model-b" };
  let seen = [];
  let out = await callGemini({ messages, env, client: fakeClient([apiError(429, "RESOURCE_EXHAUSTED"), reply(LONG)], seen) });
  assert.deepEqual(seen.map((s) => s.model), ["model-a", "model-b"]);
  assert.equal(out.reason, null);
  assert.equal(seen[1].maxOutputTokens, 1200, "same budget on the next model");

  seen = [];
  out = await callGemini({ messages, env, client: fakeClient([apiError(429, "RESOURCE_EXHAUSTED")], seen) });
  assert.equal(seen.length, 2);
  assert.equal(out.text, null);
  assert.equal(out.reason, "quota");
  assert.ok(logs.includes("[gemini] reason=quota status=429 model=model-b"));
  assertLogsClean();
});

test("timeout: no answer within the budget gives text null + reason timeout (never a half-cut answer)", async () => {
  const hang = () => new Promise(() => {});
  const out = await generate({
    contents: [{ role: "user", parts: [{ text: QUESTION }] }],
    timeoutMs: 50,
    lengthRetry: true,
    minWords: 120,
    config: geminiConfig(ENV),
    client: fakeClient([hang]),
  });
  assert.deepEqual(out, { text: null, reason: "timeout", model: "model-a" });
  assert.ok(logs.includes("[gemini] reason=timeout status=none model=model-a"));
  assertLogsClean();
});

test("classifyError: one code per condition", () => {
  const cases = [
    [apiError(429, "RESOURCE_EXHAUSTED"), "quota"],
    [apiError(404, "NOT_FOUND"), "model_not_found"],
    [apiError(400, "INVALID_ARGUMENT model is not supported"), "model_not_found"],
    [apiError(401, "UNAUTHENTICATED"), "auth"],
    [apiError(403, "PERMISSION_DENIED"), "auth"],
    [apiError(400, "INVALID_ARGUMENT API_KEY_INVALID"), "auth"],
    [apiError(504, "DEADLINE_EXCEEDED"), "timeout"],
    [Object.assign(new Error("x"), { name: "AbortError" }), "timeout"],
    [apiError(503, "UNAVAILABLE"), "overloaded"],
    [Object.assign(new Error("x"), { code: "BLOCKED" }), "blocked"],
    [apiError(500, "INTERNAL"), "other"],
  ];
  for (const [err, want] of cases) assert.equal(classifyError(err), want, err.message);
  for (const code of ["not_enabled", "no_key", "quota", "model_not_found", "auth", "timeout", "overloaded", "blocked", "short_reply", "other"]) {
    assert.ok(REASON_CODES.includes(code), code);
  }
});

test("log line format: [gemini] reason=<code> status=<status> model=<model>", () => {
  assert.equal(failureLogLine("quota", 429, "model-a"), "[gemini] reason=quota status=429 model=model-a");
  assert.equal(failureLogLine("timeout", undefined, ""), "[gemini] reason=timeout status=none model=none");
  assert.equal(failureLogLine(QUESTION, "x", `${KEY} x`), "[gemini] reason=other status=none model=invalid");
});

const conditions = [
  { reason: "not_enabled", env: { ...ENV, GEMINI_ENABLED: "false" }, steps: [reply(LONG)] },
  { reason: "no_key", env: { ...ENV, GEMINI_API_KEY: "" }, steps: [reply(LONG)] },
  { reason: "quota", env: ENV, steps: [apiError(429, "RESOURCE_EXHAUSTED")] },
  { reason: "model_not_found", env: ENV, steps: [apiError(404, "NOT_FOUND")] },
  { reason: "auth", env: ENV, steps: [apiError(403, "PERMISSION_DENIED")] },
  { reason: "timeout", env: ENV, steps: [Object.assign(new Error("aborted"), { name: "AbortError" })] },
  { reason: "overloaded", env: ENV, steps: [apiError(503, "UNAVAILABLE")] },
  { reason: "blocked", env: ENV, steps: [{ candidates: [], promptFeedback: { blockReason: "SAFETY" } }] },
  { reason: "other", env: ENV, steps: [apiError(500, "INTERNAL")] },
];

for (const c of conditions) {
  test(`callGemini: ${c.reason} for its condition, clean log and result`, async () => {
    const seen = [];
    const out = await callGemini({ messages, env: c.env, client: fakeClient(c.steps, seen) });
    assert.equal(out.text, null);
    assert.equal(out.reason, c.reason);
    if (c.reason === "not_enabled" || c.reason === "no_key") assert.equal(seen.length, 0);
    assert.ok(logs.some((l) => l.startsWith(`[gemini] reason=${c.reason} `)));
    assertLogsClean();
    assertClean(out, "result");
  });
}

// ---------- /api/chat ----------

let ipN = 0;
function chatRequest(body, ip = `10.9.0.${++ipN}`) {
  return new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": ip, cookie: `${SESSION_COOKIE}=${TEST_TOKEN}` },
    body: JSON.stringify(body),
  });
}

/** Mocks the Gemini REST endpoint the SDK calls through fetch. */
function mockGeminiError(status, word) {
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ error: { code: status, status: word, message: `echo ${QUESTION} ${KEY}` } }), {
      status,
      headers: { "Content-Type": "application/json" },
    });
}
function mockGeminiReply(text) {
  globalThis.fetch = async () =>
    Response.json({ candidates: [{ content: { role: "model", parts: [{ text }] }, finishReason: "STOP" }] });
}

test("/api/chat returns the reason field (never text or key) for each HTTP failure", async () => {
  for (const [status, word, want] of [
    [429, "RESOURCE_EXHAUSTED", "quota"],
    [404, "NOT_FOUND", "model_not_found"],
    [403, "PERMISSION_DENIED", "auth"],
    [500, "INTERNAL", "other"],
  ]) {
    Object.assign(process.env, ENV);
    logs = [];
    mockGeminiError(status, word);
    const data = await (await chatPOST(chatRequest({ messages, lang: "en" }))).json();
    assert.equal(data.fallback, true);
    assert.equal(data.reply, null);
    assert.equal(data.reason, want, `${status} -> ${want}`);
    assert.deepEqual(Object.keys(data).sort(), ["fallback", "reason", "reply"]);
    assertClean(data, "response");
    assertLogsClean();
  }
});

test("/api/chat: a full answer has no reason; a short one keeps its text and says short_reply", async () => {
  Object.assign(process.env, ENV);
  mockGeminiReply(LONG);
  let data = await (await chatPOST(chatRequest({ messages, lang: "en" }))).json();
  assert.deepEqual(Object.keys(data), ["reply"]);
  mockGeminiReply(words(20));
  data = await (await chatPOST(chatRequest({ messages, lang: "en" }))).json();
  assert.equal(data.reply, words(20));
  assert.equal(data.reason, "short_reply");
  assertLogsClean();
});

test("failed requests do not use up the chat limit; answered ones do", async () => {
  Object.assign(process.env, ENV, { GEMINI_CHAT_RATE_LIMIT: "1" });
  const ip = "10.77.0.1";
  mockGeminiError(500, "INTERNAL");
  for (let i = 0; i < 3; i++) {
    const data = await (await chatPOST(chatRequest({ messages, lang: "en" }, ip))).json();
    assert.equal(data.reason, "other", `failed request ${i} is not rate limited`);
  }
  mockGeminiReply(LONG);
  assert.equal(typeof (await (await chatPOST(chatRequest({ messages, lang: "en" }, ip))).json()).reply, "string");
  const limited = await chatPOST(chatRequest({ messages, lang: "en" }, ip));
  assert.equal(limited.status, 429);
  assert.equal((await limited.json()).reason, "rate_limited");
});

test("rate limiter: a missing or reset counter allows; refund gives the count back", () => {
  const a = createRateLimiter({ limit: 1, windowMs: 60000 });
  assert.equal(a("v1", 1000), true);
  assert.equal(a("v1", 1001), false);
  assert.equal(createRateLimiter({ limit: 1, windowMs: 60000 })("v1", 1002), true); // another instance
  a.refund("v1");
  assert.equal(a("v1", 1003), true);
  assert.equal(a("v1", 10), true); // a clock that goes back starts a new window
  const broken = createRateLimiter({ limit: () => NaN, windowMs: 60000 });
  for (let i = 0; i < 5; i++) assert.equal(broken("v", 1000 + i), true); // unknown limit: allow
});

// ---------- the browser still shows the fallback for every failure ----------

test("getReply: the fallback line appears for every failure reason, and the code is reported", async () => {
  for (const reason of REASON_CODES) {
    globalThis.fetch = async () => Response.json({ reply: null, fallback: true, reason });
    let got = null;
    assert.equal(await getReply(messages, "en", { onFallbackReason: (c) => (got = c) }), FALLBACK_REPLY, reason);
    assert.equal(got, reason);
  }
  globalThis.fetch = async () => new Response("<html>timeout</html>", { status: 504 });
  let got = null;
  assert.equal(await getReply(messages, "en", { onFallbackReason: (c) => (got = c) }), FALLBACK_REPLY);
  assert.equal(got, "timeout");
  assert.equal(fallbackReason({ reason: `${QUESTION} ${KEY}` }, 200), "other");
  // A short answer is shown as the answer (no fallback, no reason in the text).
  globalThis.fetch = async () => Response.json({ reply: "Short answer.", reason: "short_reply" });
  got = null;
  assert.equal(await getReply(messages, "en", { onFallbackReason: (c) => (got = c) }), "Short answer.");
  assert.equal(got, null);
});

// ---------- /api/gemini-check ----------

const checkRequest = (cookie) =>
  new Request("http://localhost/api/gemini-check", { headers: cookie ? { cookie: `${SESSION_COOKIE}=${cookie}` } : {} });
const CHECK_KEYS = ["maxOutputTokens", "model", "ok", "reason", "styleDefault", "thinking"];

test("/api/gemini-check needs a session", async () => {
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    throw new Error("no network");
  };
  Object.assign(process.env, ENV);
  assert.equal((await checkGET(checkRequest(null))).status, 401);
  assert.equal((await checkGET(checkRequest("not-a-valid-token"))).status, 401);
  assert.equal(calls, 0);
});

test("/api/gemini-check: only the six fields, no secrets; 3 per hour, failed checks not counted", async () => {
  Object.assign(process.env, ENV);
  const { token } = await createSession({ demo: true, personaId: "karima" });
  const bodies = [];
  globalThis.fetch = async (_url, init) => {
    bodies.push(String(init?.body ?? ""));
    return Response.json({ candidates: [{ content: { role: "model", parts: [{ text: "pong" }] }, finishReason: "STOP" }] });
  };
  const data = await (await checkGET(checkRequest(token))).json();
  assert.deepEqual(Object.keys(data).sort(), CHECK_KEYS);
  assert.deepEqual(data, { ok: true, reason: null, model: "model-a", styleDefault: "balanced", maxOutputTokens: 1200, thinking: "LOW" });
  assert.equal(bodies.length, 1);
  assert.ok(bodies[0].includes('"ping"'));
  assertClean(data, "check");

  // Failed checks give their count back.
  mockGeminiError(429, "RESOURCE_EXHAUSTED");
  for (let i = 0; i < 4; i++) {
    const fail = await (await checkGET(checkRequest(token))).json();
    assert.equal(fail.reason, "quota");
    assertClean(fail, "check failure");
  }
  mockGeminiReply("pong");
  assert.equal((await (await checkGET(checkRequest(token))).json()).ok, true);
  assert.equal((await (await checkGET(checkRequest(token))).json()).ok, true);
  const limited = await checkGET(checkRequest(token));
  assert.equal(limited.status, 429);
  const limitedData = await limited.json();
  assert.deepEqual(Object.keys(limitedData).sort(), CHECK_KEYS);
  assert.equal(limitedData.reason, "rate_limited");
  assertClean(limitedData, "limited");
  assertLogsClean();
});

test("checkGemini: switched off makes no call and says why", async () => {
  const seen = [];
  const out = await checkGemini({ env: { ...ENV, GEMINI_ENABLED: "" }, client: fakeClient([reply("pong")], seen) });
  assert.equal(out.ok, false);
  assert.equal(out.reason, "not_enabled");
  assert.equal(seen.length, 0);
});
