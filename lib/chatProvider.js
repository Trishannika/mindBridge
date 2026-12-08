// lib/chatProvider.js
// Browser-side chat provider. Talks only to our own API routes, never to
// Gemini directly (the API key stays on the server).
// Interface stays async: getReply(messages, lang) -> Promise<string>.

import { safetyReplyText } from "./safetyCategories.js";
import { scriptedReplies } from "../data/scriptedReplies.js";
import { replyLang } from "./textNormalize.js";
import { variantText } from "./fixedReplies.js";
import { normalizeStyle } from "./responseStyle.js";

/** Fixed reply for a scripted kind (data/scriptedReplies.js), "en" | "bn", wording variant. */
export function scriptedReplyText(kind, lang = "en", variant = 0) {
  return variantText(scriptedReplies[kind] ?? scriptedReplies.neutral, lang, variant);
}

export const FALLBACK_REPLY = "I could not answer just now. Please try again in a moment.";
export const BLOCKED_REPLY = "I can not help with this here. Please see the Support page.";

// Bangla versions are DRAFTS for the project owner to review.
const REPLIES = {
  fallback: { en: FALLBACK_REPLY, bn: "এই মুহূর্তে উত্তর দিতে পারিনি। একটু পরে আবার চেষ্টা করো।" },
  imageError: {
    en: "I could not read this image just now. Please try again, or ask without the image.",
    bn: "এই মুহূর্তে ছবিটি পড়তে পারিনি। আবার চেষ্টা করো, অথবা ছবি ছাড়া প্রশ্ন করো।",
  },
  blocked: {
    en: BLOCKED_REPLY,
    bn: "এখানে আমি এ বিষয়ে সাহায্য করতে পারি না। অনুগ্রহ করে সাহায্য (Support) পাতাটি দেখো।",
  },
};

/**
 * Reason code from a /api/chat JSON answer (lib/gemini.js REASON_CODES), or a
 * best guess from the HTTP status when the answer is not JSON (for example a
 * hosting timeout page). Only short lowercase codes pass; never message text.
 */
export function fallbackReason(data, status) {
  const code = data?.reason;
  if (typeof code === "string" && /^[a-z_]{1,32}$/.test(code)) return code;
  if (status === 504) return "timeout";
  if (status === 429) return "rate_limited";
  return "other";
}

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

/** Plain, friendly line shown when Gemini is off, fails, or quota/rate limit is used up. */
export function fallbackReply(lang) {
  return pick("fallback", lang);
}

/** Friendly line when the model could not handle an image. */
export function imageErrorReply(lang) {
  return pick("imageError", lang);
}

/**
 * Sends the conversation (and an optional file / image) to /api/chat.
 * Throws AbortError when `signal` is aborted (Stop button); every other
 * problem returns the friendly fallback line.
 * @param {{ role: "user" | "bot", text: string }[]} messages
 *   Already sanitized by the caller. Only the last 10 are sent, each capped
 *   at 1000 characters (the server rejects longer input).
 * @param {"bn" | "en"} lang
 * @param {{ signal?: AbortSignal, attachment?: { name: string, text: string },
 *   image?: { data: string }, style?: { length: string, tone: string } }} [options]
 *   style: response style presets (Settings); the server accepts only known values.
 *   learningSupport: G8 setting (true = hints first).
 * @returns {Promise<string>}
 */
export async function getReply(
  messages,
  lang = "en",
  { signal, attachment, image, style, learningSupport, onFallbackReason } = {},
) {
  // onFallbackReason(code): called once when the fallback line is returned, so
  // the UI can show "Reason: <code>" under it. Codes only, never message text.
  const report = (code) => {
    if (typeof onFallbackReason === "function") onFallbackReason(code);
  };
  const payload = messages
    .slice(-MAX_MESSAGES)
    .map((m) => ({ role: m.role, text: String(m.text).slice(0, MAX_CHARS) }))
    .filter((m) => m.text.trim() !== "");
  if (payload.length === 0) return fallbackReply(lang);

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: payload,
        lang,
        ...(attachment ? { attachment: { name: attachment.name, text: attachment.text } } : {}),
        ...(image ? { image: { mimeType: "image/jpeg", data: image.data } } : {}),
        // Always sent: a missing or unknown style is the default (Balanced).
        ...(({ length, tone }) => ({ length, tone }))(normalizeStyle(style)),
        ...(typeof learningSupport === "boolean" ? { learningSupport } : {}),
      }),
      signal,
    });
    const data = await res.json().catch(() => null);
    if (data?.blocked && typeof data.scripted === "string") {
      const lastUser = [...payload].reverse().find((m) => m.role === "user");
      return scriptedReplyText(data.scripted, replyLang(lastUser?.text ?? "", lang));
    }
    if (data?.blocked) {
      // The server's safety check (defence in depth) found a safety category.
      if (typeof data.category === "string") {
        const lastUser = [...payload].reverse().find((m) => m.role === "user");
        return safetyReplyText({ category: data.category, sub: data.sub ?? null }, lastUser?.text ?? "", lang);
      }
      return blockedReply(lang);
    }
    if (res.ok && typeof data?.reply === "string" && data.reply.trim() !== "") {
      return data.reply;
    }
    report(fallbackReason(data, res.status));
    if (data?.imageError) return imageErrorReply(lang);
    return fallbackReply(lang);
  } catch (err) {
    if (err?.name === "AbortError") throw err; // the user pressed Stop
    report("network");
    return fallbackReply(lang);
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
