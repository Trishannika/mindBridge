// app/api/gemini-check/route.js
// GET -> { ok, reason, model, styleDefault, maxOutputTokens, thinking }.
// Settings > About > "Check Gemini connection". Makes ONE tiny Gemini call
// ("ping", smallest output) so local and production settings can be compared:
//   ok: true | false, reason: a code from lib/gemini.js REASON_CODES or null,
//   model: the model that answered (or GEMINI_MODEL), styleDefault,
//   maxOutputTokens and thinking: the effective values from lib/geminiConfig.js.
// Never returns the API key, other env values, headers or an error body.
// Needs a session (account or demo persona; also checked in proxy.js).
// Rate limit: 3 calls per hour per session (GEMINI_CHECK_RATE_LIMIT; in
// memory, best effort; a missing counter allows the call, a failed check
// gives its count back). DEMO_ONLY=true or Gemini off: no call is made.

import { createHash } from "node:crypto";
import { checkGemini, geminiConfig } from "../../../lib/gemini.js";
import { logConfigSummaryOnce } from "../../../lib/geminiConfig.js";
import { createRateLimiter } from "../../../lib/rateLimit.js";
import { sessionFromRequest, tokenFromRequest, unauthorized } from "../../../lib/auth.js";

// The check stops after 10 s (lib/geminiConfig.js CHECK_TIMEOUT_MS).
export const maxDuration = 30;

const allow = createRateLimiter({ limit: () => geminiConfig().checkRateLimitPerHour, windowMs: 60 * 60 * 1000 });

const NO_STORE = { "Cache-Control": "no-store" };

/** Rate-limit key for this session: a one-way hash of the session token, kept in memory only. */
function sessionKey(request) {
  return createHash("sha256").update(`gemini-check:${tokenFromRequest(request) ?? ""}`).digest("hex");
}

export async function GET(request) {
  // Reading the request (cookie) keeps this handler dynamic: it runs per
  // request and reads env then, never at build time or module load.
  if (!(await sessionFromRequest(request))) return unauthorized();
  const config = geminiConfig();
  logConfigSummaryOnce(config);
  const key = sessionKey(request);
  if (!allow(key)) {
    return Response.json(
      {
        ok: false,
        reason: "rate_limited",
        model: config.model,
        styleDefault: config.styleDefault,
        maxOutputTokens: config.maxOutputTokens,
        thinking: config.thinkingLevel,
      },
      { status: 429, headers: NO_STORE },
    );
  }
  const result = await checkGemini();
  if (!result.ok) allow.refund(key);
  const { ok, reason, model, styleDefault, maxOutputTokens, thinking } = result;
  return Response.json({ ok, reason, model, styleDefault, maxOutputTokens, thinking }, { headers: NO_STORE });
}
