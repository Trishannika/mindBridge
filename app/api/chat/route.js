// app/api/chat/route.js
// POST { messages: [{ role: "user" | "bot", text }], lang, attachment?, image?, length?, tone? }
//   -> { reply } or a fallback / blocked flag.
// attachment: { name, text } (text max 4000 characters, sanitized again here)
// image: { mimeType: "image/jpeg", data: base64 } (only if images are allowed,
//        decoded max 1.5 MB, one image)
// Server only. Never logs message text, file names, file content or image data.
// length / tone: response style presets only (lib/responseStyle.js).
// DEMO_ONLY=true: always returns the fallback and never calls Gemini.

import {
  callGemini,
  filterReply,
  geminiConfig,
  lastUserMessageIsSerious,
  validateChatBody,
} from "../../../lib/gemini.js";
import { hasSeriousPhrase } from "../../../lib/triggers.js";
import { validateAttachment, validateImage } from "../../../lib/attachments.js";
import { imagesAllowed } from "../../../lib/appConfig.js";
import { validateStyle } from "../../../lib/responseStyle.js";
import { clientKey, createRateLimiter } from "../../../lib/rateLimit.js";

const allow = createRateLimiter({ limit: 20, windowMs: 60 * 1000 });
const ALLOWED_KEYS = new Set(["messages", "lang", "attachment", "image", "length", "tone"]);

export async function POST(request) {
  if (geminiConfig().demoOnly) {
    return Response.json({ reply: null, fallback: true, demoOnly: true });
  }
  if (!allow(clientKey(request))) {
    return Response.json({ reply: null, fallback: true }, { status: 429 });
  }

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

  const style = validateStyle({ length: body.length, tone: body.tone });
  if (!style.ok) return Response.json({ error: "invalid_style" }, { status: 400 });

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

  // Safety check on the server too: serious phrases (in the message OR in the
  // file text) are never sent to Gemini.
  if (lastUserMessageIsSerious(input.messages) || (attachment && hasSeriousPhrase(attachment.text))) {
    return Response.json({ reply: null, blocked: true });
  }

  if (!geminiConfig().enabled) {
    return Response.json({ reply: null, fallback: true });
  }

  const raw = await callGemini({ messages: input.messages, attachment, image, style: style.value });
  const reply = filterReply(raw);
  if (reply === null) {
    // With an image, a failure is most often the model refusing image input.
    return Response.json({ reply: null, fallback: true, ...(image ? { imageError: true } : {}) });
  }
  return Response.json({ reply });
}
