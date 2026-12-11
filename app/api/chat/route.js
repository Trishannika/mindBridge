// app/api/chat/route.js
// POST { messages: [{ role: "user" | "bot", text }], lang, attachment?, image?, length?, tone? }
//   -> { reply } or a fallback / blocked flag.
// attachment: { name, text } (text max 4000 characters, sanitized again here)
// image: { mimeType: "image/jpeg", data: base64 } (only if images are allowed,
//        decoded max 1.5 MB, one image)
// Server only. Never logs message text, file names, file content or image data.
// length / tone: response style presets only (lib/responseStyle.js).
// learningSupport: true | false (G8, default true): adds one fixed sentence.
// Guideline rules: medicine and diagnosis questions (G11, G12) are also
// refused here ({ reply: null, blocked: true, scripted }) and never reach Gemini.
// DEMO_ONLY=true: always returns the fallback and never calls Gemini.
// Safety layer v2: the last user message AND the attachment text are classified
// (lib/triggers.js classifyMessage -> lib/safetyCategories.js). Any of the five
// categories returns { reply: null, blocked: true, category, sub } and Gemini is
// never called, also in DEMO_ONLY mode.

import {
  callGemini,
  failureLogLine,
  filterReply,
  geminiConfig,
  lastUserMessageSafety,
  validateChatBody,
} from "../../../lib/gemini.js";
import { classifyMessage, scriptedKind } from "../../../lib/triggers.js";
import { validateAttachment, validateImage } from "../../../lib/attachments.js";
import { imagesAllowed } from "../../../lib/appConfig.js";
import { normalizeStyle, validateLearning } from "../../../lib/responseStyle.js";
import { logConfigSummaryOnce } from "../../../lib/geminiConfig.js";
import { clientKey, createRateLimiter } from "../../../lib/rateLimit.js";
import { sessionFromRequest, unauthorized } from "../../../lib/auth.js";

// Vercel: Gemini has a 40 s budget (GEMINI_TIMEOUT_MS in lib/geminiConfig.js,
// retries and model fallback included), so the function may run up to 60 s
// (lib/geminiConfig.js CHAT_MAX_DURATION_S; Next.js needs the literal here).
// Node.js runtime is the default; cacheComponents does not allow a `runtime`
// export (not even "nodejs": the build fails), so none is set here.
// Env values are read per request inside POST (geminiConfig()), never at module load.
// Failures return { reply: null, fallback: true, reason } with a reason code
// from lib/gemini.js REASON_CODES only (no message text, no error body).
// A short answer is returned with reason "short_reply" (the text is unchanged).
export const maxDuration = 60;

// Best effort, per instance (serverless instances do not share memory): a
// missing counter allows the request, and a request that does not end in a
// Gemini answer gives its count back (allow.refund).
const allow = createRateLimiter({ limit: () => geminiConfig().chatRateLimitPerMinute, windowMs: 60 * 1000 });
const ALLOWED_KEYS = new Set(["messages", "lang", "attachment", "image", "length", "tone", "learningSupport"]);
// Scripted kinds the server also refuses (content limits: no medicine, no diagnosis).
const SERVER_SCRIPTED = new Set(["medicine_question", "medicine_general", "diagnosis_request"]);

function blockedResponse(safety) {
  return Response.json({ reply: null, blocked: true, category: safety.category, sub: safety.sub ?? null });
}

/** Safety check of the last user message and any attachment text. Never logs. */
function safetyOf(messages, attachmentText) {
  return (
    lastUserMessageSafety(messages) ??
    (typeof attachmentText === "string" && attachmentText !== "" ? classifyMessage(attachmentText) : null)
  );
}

export async function POST(request) {
  // A session (account or demo persona) is required. Checked here as well as
  // in proxy.js. The safety checks below are unchanged.
  if (!(await sessionFromRequest(request))) return unauthorized();
  logConfigSummaryOnce(geminiConfig());
  if (geminiConfig().demoOnly) {
    // Gemini is never called here. A blocked message still gets the safety answer.
    const body = await request.json().catch(() => null);
    const input = validateChatBody(body);
    const safety = input.ok ? safetyOf(input.messages, body?.attachment?.text) : null;
    if (safety) return blockedResponse(safety);
    return Response.json({ reply: null, fallback: true, demoOnly: true, reason: "not_enabled" });
  }
  const key = clientKey(request);
  if (!allow(key)) {
    return Response.json({ reply: null, fallback: true, reason: "rate_limited" }, { status: 429 });
  }
  const outcome = { answered: false };
  try {
    return await answer(request, outcome);
  } finally {
    // Failed, blocked or invalid requests do not use up the limit.
    if (!outcome.answered) allow.refund(key);
  }
}

async function answer(request, outcome) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }

  const input = validateChatBody(body);
  if (!input.ok || Object.keys(body).some((k) => !ALLOWED_KEYS.has(k))) {
    return Response.json({ error: "invalid_input" }, { status: 400 });
  }

  // A missing or invalid style becomes the default (Balanced, friendly), so
  // every request carries a style line. Only preset sentences reach the model.
  const style = { value: normalizeStyle({ length: body.length, tone: body.tone }) };
  const learning = validateLearning(body.learningSupport);
  if (!learning.ok) return Response.json({ error: "invalid_style" }, { status: 400 });

  let attachment = null;
  if (body.attachment !== undefined && body.attachment !== null) {
    const result = validateAttachment(body.attachment);
    if (!result.ok) return Response.json({ error: "invalid_attachment" }, { status: 400 });
    attachment = result.value;
  }

  let image = null;
  if (body.image !== undefined && body.image !== null) {
    const result = validateImage(body.image, imagesAllowed());
    if (!result.ok) return Response.json({ error: "invalid_image" }, { status: 400 });
    image = result.value;
  }

  // Safety check on the server too: any safety category (in the last user
  // message OR in the file text) is never sent to Gemini.
  const safety = safetyOf(input.messages, attachment?.text);
  if (safety) return blockedResponse(safety);
  const lastUser = input.messages[input.messages.length - 1].text;
  const kind = scriptedKind(lastUser);
  if (kind && SERVER_SCRIPTED.has(kind)) return Response.json({ reply: null, blocked: true, scripted: kind });

  const config = geminiConfig();
  if (!config.enabled) {
    console.warn(failureLogLine(config.reason, "none", config.model));
    return Response.json({ reply: null, fallback: true, reason: config.reason });
  }

  const { text: raw, reason, model } = await callGemini({
    messages: input.messages,
    attachment,
    image,
    style: style.value,
    learning: learning.value,
  });
  const reply = raw === null ? null : filterReply(raw, input.lang);
  if (reply === null) {
    // raw === null: Gemini failed (reason from callGemini, already logged).
    // Otherwise filterReply() dropped the answer (medicine words): "filtered".
    const why = raw === null ? (reason ?? "other") : "filtered";
    if (raw !== null) console.warn(failureLogLine(why, "none", model));
    // With an image, a failure is most often the model refusing image input.
    return Response.json({ reply: null, fallback: true, reason: why, ...(image ? { imageError: true } : {}) });
  }
  outcome.answered = true;
  return Response.json(reason === "short_reply" ? { reply, reason } : { reply });
}
