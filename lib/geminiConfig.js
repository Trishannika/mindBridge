// lib/geminiConfig.js
// SERVER ONLY. The ONE source of truth for every Gemini setting: model chain,
// output budget, timeouts, retries, thinking level, rate limits and the
// minimum answer length per response style. Every other file reads these
// values from here; none hard-codes them.
//
// Read at request time: call geminiConfig() inside a route handler, never at
// module load, so a cold start on Vercel always sees the current env values.
//
// Defaults give the FULL-LENGTH behaviour (Balanced style, 1200 output
// tokens, lowest thinking level). A missing, empty or invalid env value
// always falls back to the default; it never switches to a shorter mode.
// Every value in use is printed once per cold start (configSummaryLine), so
// local and Vercel logs can be compared. The API key is never printed.

/**
 * Documented defaults. Env names are listed next to each value.
 * Model names have NO default: they come only from GEMINI_MODEL / GEMINI_MODELS.
 */
export const DEFAULTS = Object.freeze({
  // GEMINI_MAX_OUTPUT_TOKENS. The limit counts thinking tokens too, so it
  // leaves room for a structured 120 to 300 word answer (Bangla needs more
  // tokens per word).
  maxOutputTokens: 1200,
  // GEMINI_RETRY_MAX_OUTPUT_TOKENS. Budget for the one retry after an empty,
  // cut-off (MAX_TOKENS) or too short reply.
  retryMaxOutputTokens: 2000,
  // GEMINI_TIMEOUT_MS. Overall budget of one chat answer, retries and model
  // fallback included. Must stay below the /api/chat maxDuration (60 s).
  timeoutMs: 40000,
  // GEMINI_THINKING_LEVEL. MINIMAL | LOW | MEDIUM | HIGH. LOW is the lowest
  // level gemini-3.8-flash supports ("minimal" is rejected by that model).
  // A model that supports MINIMAL can be switched to it with this variable.
  thinkingLevel: "LOW",
  // GEMINI_CHAT_RATE_LIMIT: chat requests per minute per IP (per instance, best effort).
  chatRateLimitPerMinute: 20,
  // GEMINI_NUDGE_RATE_LIMIT: nudge rewordings per minute per IP.
  nudgeRateLimitPerMinute: 20,
  // GEMINI_CHECK_RATE_LIMIT: /api/gemini-check calls per hour per session.
  checkRateLimitPerHour: 3,
  // GEMINI_MIN_WORDS_SHORT / _BALANCED / _DETAILED: a study answer shorter
  // than this is retried once with a larger budget.
  minWords: Object.freeze({ short: 40, balanced: 120, detailed: 200 }),
});

/** Fixed values (no env): retry and the small side requests. */
export const STYLE_DEFAULT = "balanced";
export const RETRY_STATUSES = Object.freeze([503, 504]); // one retry, only for these
export const RETRY_DELAY_MS = 1000;
export const MIN_RETRY_WINDOW_MS = 3000; // skip any retry if less time than this is left
export const NUDGE_TIMEOUT_MS = 4000;
export const CHECK_TIMEOUT_MS = 10000;
export const CHECK_MAX_OUTPUT_TOKENS = 16;
export const CHAT_MAX_DURATION_S = 60; // /api/chat maxDuration (literal there too: Next.js reads it statically)
export const THINKING_LEVELS = Object.freeze(["MINIMAL", "LOW", "MEDIUM", "HIGH"]);

/**
 * Cleans an env value: trims spaces and one pair of surrounding quotes, so
 * `"gemini-x"` or ` true ` pasted into a hosting dashboard still work.
 */
export function cleanEnv(value) {
  let v = String(value ?? "").trim();
  if (v.length >= 2 && /^(["'])[\s\S]*\1$/.test(v)) v = v.slice(1, -1).trim();
  return v;
}

/** Whole number from env within [min, max]; anything else gives the default. */
function intEnv(value, fallback, min, max) {
  const v = cleanEnv(value);
  if (!/^\d+$/.test(v)) return fallback;
  const n = Number(v);
  return n >= min && n <= max ? n : fallback;
}

/**
 * Model chain: GEMINI_MODEL first, then the optional comma-separated
 * GEMINI_MODELS list (fallback models), cleaned and without duplicates.
 */
export function modelChain(env = process.env) {
  const list = [cleanEnv(env.GEMINI_MODEL), ...String(env.GEMINI_MODELS ?? "").split(",").map(cleanEnv)]
    .map((m) => m.replace(/^models\//, ""))
    .filter((m) => m !== "");
  return [...new Set(list)];
}

/** Lower of two thinking levels (the retry never thinks more than the first try). */
function lowerThinking(a, b) {
  return THINKING_LEVELS.indexOf(a) <= THINKING_LEVELS.indexOf(b) ? a : b;
}

/**
 * Every Gemini setting, read from env now. Never exposed to the client as a
 * whole (apiKey is in here).
 * `reason` says why Gemini is off: not_enabled | no_key | model_not_found | null.
 */
export function geminiConfig(env = process.env) {
  const apiKey = cleanEnv(env.GEMINI_API_KEY);
  const models = modelChain(env);
  const model = models[0] ?? "";
  // DEMO_ONLY=true (public demo): Gemini is never called, whatever else is set.
  const demoOnly = env.DEMO_ONLY === "true";
  const switchedOn = cleanEnv(env.GEMINI_ENABLED).toLowerCase() === "true";
  const reason = demoOnly || !switchedOn ? "not_enabled" : apiKey === "" ? "no_key" : model === "" ? "model_not_found" : null;

  const level = cleanEnv(env.GEMINI_THINKING_LEVEL).toUpperCase();
  const thinkingLevel = THINKING_LEVELS.includes(level) ? level : DEFAULTS.thinkingLevel;
  const maxOutputTokens = intEnv(env.GEMINI_MAX_OUTPUT_TOKENS, DEFAULTS.maxOutputTokens, 256, 8192);
  // The retry budget is never smaller than the first one.
  const retryMaxOutputTokens = Math.max(
    maxOutputTokens,
    intEnv(env.GEMINI_RETRY_MAX_OUTPUT_TOKENS, DEFAULTS.retryMaxOutputTokens, 256, 8192),
  );

  return {
    apiKey,
    model,
    models,
    demoOnly,
    enabled: reason === null,
    reason,
    rewordNudges: (env.GEMINI_REWORD_NUDGES ?? "true") !== "false",
    maxOutputTokens,
    retryMaxOutputTokens,
    // Leaves at least 5 s of the 60 s function limit for the rest of the route.
    timeoutMs: intEnv(env.GEMINI_TIMEOUT_MS, DEFAULTS.timeoutMs, 5000, (CHAT_MAX_DURATION_S - 5) * 1000),
    thinkingLevel,
    retryThinkingLevel: lowerThinking(thinkingLevel, "LOW"),
    styleDefault: STYLE_DEFAULT,
    minWords: {
      short: intEnv(env.GEMINI_MIN_WORDS_SHORT, DEFAULTS.minWords.short, 0, 1000),
      balanced: intEnv(env.GEMINI_MIN_WORDS_BALANCED, DEFAULTS.minWords.balanced, 0, 1000),
      detailed: intEnv(env.GEMINI_MIN_WORDS_DETAILED, DEFAULTS.minWords.detailed, 0, 1000),
    },
    chatRateLimitPerMinute: intEnv(env.GEMINI_CHAT_RATE_LIMIT, DEFAULTS.chatRateLimitPerMinute, 1, 10000),
    nudgeRateLimitPerMinute: intEnv(env.GEMINI_NUDGE_RATE_LIMIT, DEFAULTS.nudgeRateLimitPerMinute, 1, 10000),
    checkRateLimitPerHour: intEnv(env.GEMINI_CHECK_RATE_LIMIT, DEFAULTS.checkRateLimitPerHour, 1, 1000),
  };
}

/** Model name for logs: only safe characters, "none" when empty. */
export function safeModelName(model) {
  if (typeof model !== "string" || model === "") return "none";
  return /^[A-Za-z0-9._\-/]{1,80}$/.test(model) ? model : "invalid";
}

/**
 * One-line summary of the effective config, for the server log. Contains NO
 * secret: the key appears only as key=set | key=missing.
 */
export function configSummaryLine(config) {
  const c = config;
  return [
    "[gemini] config",
    `enabled=${c.enabled}`,
    `reason=${c.reason ?? "none"}`,
    `demoOnly=${c.demoOnly}`,
    `key=${c.apiKey ? "set" : "missing"}`,
    `models=${c.models.length ? c.models.map(safeModelName).join(",") : "none"}`,
    `maxOutputTokens=${c.maxOutputTokens}`,
    `retryMaxOutputTokens=${c.retryMaxOutputTokens}`,
    `timeoutMs=${c.timeoutMs}`,
    `thinking=${c.thinkingLevel}`,
    `retryThinking=${c.retryThinkingLevel}`,
    `styleDefault=${c.styleDefault}`,
    `minWords=${c.minWords.short}/${c.minWords.balanced}/${c.minWords.detailed}`,
    `chatLimit=${c.chatRateLimitPerMinute}/min`,
    `checkLimit=${c.checkRateLimitPerHour}/h`,
  ].join(" ");
}

let summaryLogged = false;

/** Prints configSummaryLine once per server instance (cold start). Returns true when it printed. */
export function logConfigSummaryOnce(config = geminiConfig(), log = console.info) {
  if (summaryLogged) return false;
  summaryLogged = true;
  log(configSummaryLine(config));
  return true;
}

/** Tests only: lets the next call print the summary again. */
export function resetConfigSummaryForTests() {
  summaryLogged = false;
}
