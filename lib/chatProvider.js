// lib/chatProvider.js
// Browser-side chat provider. Talks only to our own API routes, never to
// Gemini directly (the API key stays on the server).
// Interface stays async: getReply(messages, lang) -> Promise<string>.

export const DEMO_REPLY = "I am a demo companion. I do not give advice.";
export const BLOCKED_REPLY = "I can not help with this here. Please see the Support page.";

// Bangla versions are DRAFTS for the project owner to review.
const REPLIES = {
  demo: { en: DEMO_REPLY, bn: "আমি একটি ডেমো কম্প্যানিয়ন। আমি কোনো পরামর্শ দিই না।" },
  blocked: {
    en: BLOCKED_REPLY,
    bn: "এখানে আমি এ বিষয়ে সাহায্য করতে পারি না। অনুগ্রহ করে সাহায্য (Support) পাতাটি দেখো।",
  },
};

export const MAX_MESSAGES = 10;
export const MAX_CHARS = 1000;
export const NUDGE_CLIENT_TIMEOUT_MS = 3000;

function pick(kind, lang) {
  return REPLIES[kind][lang === "bn" ? "bn" : "en"];
}

/** Fixed neutral line used when a message must not go to Gemini. */
export function blockedReply(lang) {
  return pick("blocked", lang);
}

/** Fixed demo reply used when Gemini is off, fails, or is rate limited. */
export function demoReply(lang) {
  return pick("demo", lang);
}

/**
 * @param {{ role: "user" | "bot", text: string }[]} messages
 *   Already sanitized by the caller. Only the last 10 are sent, each capped
 *   at 1000 characters (the server rejects longer input).
 * @param {"bn" | "en"} lang
 * @returns {Promise<string>}
 */
export async function getReply(messages, lang = "en") {
  const payload = messages
    .slice(-MAX_MESSAGES)
    .map((m) => ({ role: m.role, text: String(m.text).slice(0, MAX_CHARS) }))
    .filter((m) => m.text.trim() !== "");
  if (payload.length === 0) return demoReply(lang);

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: payload, lang }),
    });
    const data = await res.json().catch(() => null);
    if (data?.blocked) return blockedReply(lang);
    if (res.ok && typeof data?.reply === "string" && data.reply.trim() !== "") {
      return data.reply;
    }
    return demoReply(lang);
  } catch {
    return demoReply(lang);
  }
}

/**
 * Asks the server for a lightly reworded nudge text. Sends only the trigger
 * id and language, never chat text. Returns null after 3 s or on any failure;
 * the caller then shows the approved text from data/nudgeTexts.js.
 */
export async function getNudgeWording(triggerId, lang = "en") {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), NUDGE_CLIENT_TIMEOUT_MS);
  try {
    const res = await fetch("/api/nudge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ triggerId, lang }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    return typeof data?.text === "string" && data.text.trim() !== "" ? data.text : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
