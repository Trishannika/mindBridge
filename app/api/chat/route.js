// app/api/chat/route.js
// POST { messages: [{ role: "user" | "bot", text }], lang } -> { reply } or fallback.
// Server only. Never logs message text. See lib/gemini.js.
// DEMO_ONLY=true: always returns the fallback and never calls Gemini.

import {
  callGemini,
  filterReply,
  geminiConfig,
  lastUserMessageIsSerious,
  validateChatBody,
} from "../../../lib/gemini.js";
import { clientKey, createRateLimiter } from "../../../lib/rateLimit.js";

const allow = createRateLimiter({ limit: 20, windowMs: 60 * 1000 });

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
  if (!input.ok) {
    return Response.json({ error: "invalid_input" }, { status: 400 });
  }

  // Safety check on the server too: serious phrases are never sent to Gemini.
  if (lastUserMessageIsSerious(input.messages)) {
    return Response.json({ reply: null, blocked: true });
  }

  if (!geminiConfig().enabled) {
    return Response.json({ reply: null, fallback: true });
  }

  const raw = await callGemini({ messages: input.messages });
  const reply = filterReply(raw);
  if (reply === null) {
    return Response.json({ reply: null, fallback: true });
  }
  return Response.json({ reply });
}
