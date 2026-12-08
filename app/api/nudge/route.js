// app/api/nudge/route.js
// POST { triggerId, lang } -> { text, reworded }
// Receives NO chat text. Gemini may only lightly reword the approved text from
// data/nudgeTexts.js. On any problem the approved text is returned unchanged.
// Turn rewording off with GEMINI_REWORD_NUDGES=false.
// DEMO_ONLY=true: always returns the approved text and never calls Gemini.

import { nudgeTexts } from "../../../data/nudgeTexts.js";
import { geminiConfig, rewordNudge } from "../../../lib/gemini.js";
import { logConfigSummaryOnce } from "../../../lib/geminiConfig.js";
import { clientKey, createRateLimiter } from "../../../lib/rateLimit.js";
import { sessionFromRequest, unauthorized } from "../../../lib/auth.js";

const KNOWN_TRIGGERS = ["direct_answer", "break", "personal_info", "support"];
// Limit from lib/geminiConfig.js; a failed rewording gives its count back.
const allow = createRateLimiter({ limit: () => geminiConfig().nudgeRateLimitPerMinute, windowMs: 60 * 1000 });

export async function POST(request) {
  // A session (account or demo persona) is required (also checked in proxy.js).
  if (!(await sessionFromRequest(request))) return unauthorized();
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }

  const triggerId = body?.triggerId;
  if (!KNOWN_TRIGGERS.includes(triggerId) || !nudgeTexts[triggerId]) {
    return Response.json({ error: "invalid_input" }, { status: 400 });
  }
  const lang = body?.lang === "bn" ? "bn" : "en";
  const approvedText = nudgeTexts[triggerId][lang];

  const config = geminiConfig();
  logConfigSummaryOnce(config);
  const key = clientKey(request);
  if (config.demoOnly || !config.enabled || !config.rewordNudges || !allow(key)) {
    return Response.json({ text: approvedText, reworded: false });
  }

  const reworded = await rewordNudge({ approvedText, lang });
  if (reworded === null) {
    allow.refund(key);
    return Response.json({ text: approvedText, reworded: false });
  }
  return Response.json({ text: reworded, reworded: true });
}
