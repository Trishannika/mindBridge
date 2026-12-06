// lib/gemini.js
// SERVER ONLY. Import this only from app/api/* route handlers, never from a
// client component. GEMINI_API_KEY is read here and never sent to the browser.
//
// The pure helpers (trimHistory, buildContents, filterReply, validate*, ...)
// make no network calls and are unit tested in lib/gemini.test.mjs.
// Only callGemini / rewordNudge talk to the network. The SDK is loaded lazily
// inside them, so the tests never load it.
//
// Logging rule: log ONLY an error status (number or short code). Never log
// message text, prompts, replies, or the API key.

import { sanitize } from "./sanitizer.js";
import { hasSeriousPhrase } from "./triggers.js";

export const MAX_MESSAGES = 10;
export const MAX_CHARS = 1000;
export const CHAT_TIMEOUT_MS = 15000;
export const NUDGE_TIMEOUT_MS = 4000;
export const NUDGE_MAX_CHARS = 200;

export const SYSTEM_INSTRUCTION =
  "You are a study helper inside a research demo. Answer study questions briefly and clearly, in the language the user writes in (Bangla or English). You are NOT a counsellor and NOT a human. Do not give mental-health advice, diagnoses, or labels. Never suggest medicine, supplements, or treatment. If the user talks about emotional distress or health, reply with one neutral sentence saying you cannot help with that here and that the Support page lists people who can. Do not encourage the user to keep chatting or to come back. Do not ask for personal information. Do not claim benefits.";

// Editable lists. Case-insensitive substring match.
// A reply containing any of these is dropped and the fallback is used.
// Note: "supplement" is left out on purpose (it would block "supplementary angles").
export const BANNED_REPLY_WORDS = [
  "paracetamol",
  "tablet",
  "dose",
  "dosage",
  "antidepressant",
  "medication",
  "medicine",
  "prescription",
  "ওষুধ",
  "ঔষধ",
  "ট্যাবলেট",
  "ডোজ",
  "সাপ্লিমেন্ট",
];

// Extra words a reworded NUDGE must not contain (labels / diagnoses).
export const BANNED_NUDGE_WORDS = [
  ...BANNED_REPLY_WORDS,
  "depress",
  "anxiety",
  "disorder",
  "diagnos",
  "therapy",
  "treatment",
  "addict",
  "বিষণ্ণ",
  "ডিপ্রেশন",
  "উদ্বেগজনিত",
  "চিকিৎসা",
  "আসক্ত",
];

function containsAny(text, list) {
  const lower = text.toLowerCase();
  return list.some((w) => lower.includes(w.toLowerCase()));
}

// ---------- env ----------

/** Reads the Gemini settings at request time. Never exposed to the client. */
export function geminiConfig(env = process.env) {
  const apiKey = env.GEMINI_API_KEY || "";
  const model = env.GEMINI_MODEL || "";
  return {
    apiKey,
    model,
    enabled: env.GEMINI_ENABLED === "true" && apiKey !== "" && model !== "",
    rewordNudges: (env.GEMINI_REWORD_NUDGES ?? "true") !== "false",
  };
}

// ---------- pure helpers ----------

/** Keeps the last `max` messages and caps each text at MAX_CHARS characters. */
export function trimHistory(messages, max = MAX_MESSAGES) {
  if (!Array.isArray(messages)) return [];
  return messages.slice(-max).map((m) => ({
    ...m,
    text: String(m?.text ?? "").slice(0, MAX_CHARS),
  }));
}

/**
 * Maps chat messages to Gemini `contents`. Every text is sanitized here again,
 * even if the client already did it. Roles: user -> "user", bot -> "model".
 * Leading model turns are dropped (a conversation must start with the user),
 * and consecutive turns with the same role are merged.
 */
export function buildContents(messages) {
  const contents = [];
  for (const m of messages ?? []) {
    const role = m?.role === "user" ? "user" : "model";
    const text = sanitize(String(m?.text ?? ""));
    if (text.trim() === "") continue;
    if (contents.length === 0 && role === "model") continue;
    const last = contents[contents.length - 1];
    if (last && last.role === role) last.parts.push({ text });
    else contents.push({ role, parts: [{ text }] });
  }
  return contents;
}

/** Returns the reply, or null if it is empty or mentions medicine/treatment. */
export function filterReply(text) {
  if (typeof text !== "string") return null;
  const trimmed = text.trim();
  if (trimmed === "") return null;
  if (containsAny(trimmed, BANNED_REPLY_WORDS)) return null;
  return trimmed;
}

/** True if the last user message contains a serious phrase (lib/triggers.js). */
export function lastUserMessageIsSerious(messages) {
  const lastUser = [...(messages ?? [])].reverse().find((m) => m?.role === "user");
  return lastUser ? hasSeriousPhrase(lastUser.text) : false;
}

/**
 * Validates POST /api/chat bodies.
 * @returns {{ ok: true, messages: {role: string, text: string}[], lang: "bn" | "en" } | { ok: false }}
 */
export function validateChatBody(body) {
  const messages = body?.messages;
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_MESSAGES) {
    return { ok: false };
  }
  for (const m of messages) {
    if (!m || typeof m !== "object") return { ok: false };
    if (m.role !== "user" && m.role !== "bot") return { ok: false };
    if (typeof m.text !== "string" || m.text.length === 0 || m.text.length > MAX_CHARS) {
      return { ok: false };
    }
  }
  if (messages[messages.length - 1].role !== "user") return { ok: false };
  return {
    ok: true,
    messages: messages.map((m) => ({ role: m.role, text: m.text })),
    lang: body.lang === "bn" ? "bn" : "en",
  };
}

/** Prompt for rewording an approved nudge. Contains NO chat text. */
export function buildNudgePrompt(approvedText, lang) {
  const language = lang === "bn" ? "Bangla" : "English";
  return [
    `Lightly reword the message below in ${language}.`,
    "Keep exactly the same meaning and the same gentle, optional tone.",
    "Use one or two short sentences.",
    "No advice, no diagnosis, no labels, no medicine, no benefit claims, no commands.",
    "Return only the reworded message, without quotes.",
    "",
    `Message: ${approvedText}`,
  ].join("\n");
}

/** Returns the cleaned reworded nudge, or null if it must not be used. */
export function validateNudgeOutput(text) {
  if (typeof text !== "string") return null;
  const cleaned = text.trim().replace(/^["'“”‘’]+|["'“”‘’]+$/g, "").trim();
  if (cleaned === "" || cleaned.length >= NUDGE_MAX_CHARS) return null;
  if (cleaned.includes("\n")) return null;
  if (containsAny(cleaned, BANNED_NUDGE_WORDS)) return null;
  return cleaned;
}

/** Status for logs only: a number or a short code. Never the error message. */
export function errorStatus(err) {
  if (err?.name === "AbortError" || err?.name === "TimeoutError" || err?.code === "TIMEOUT") {
    return "timeout";
  }
  if (typeof err?.status === "number") return err.status;
  return "unknown";
}

// ---------- network ----------

async function generate({ contents, systemInstruction, timeoutMs, label }) {
  const { apiKey, model, enabled } = geminiConfig();
  if (!enabled) return null;

  const controller = new AbortController();
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      const e = new Error("timeout");
      e.code = "TIMEOUT";
      reject(e);
    }, timeoutMs);
  });

  try {
    const { GoogleGenAI } = await import("@google/genai");
    const ai = new GoogleGenAI({ apiKey });
    const request = ai.models.generateContent({
      model,
      contents,
      config: {
        ...(systemInstruction ? { systemInstruction } : {}),
        abortSignal: controller.signal,
        httpOptions: { timeout: timeoutMs },
      },
    });
    const response = await Promise.race([request, timeout]);
    return response?.text ?? null;
  } catch (err) {
    console.warn(`[gemini] ${label} failed: status=${errorStatus(err)}`);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Asks Gemini for a study answer. Returns the raw reply text or null on any
 * error, 429, or timeout (15 s). The caller runs filterReply().
 */
export async function callGemini({ messages }) {
  const contents = buildContents(trimHistory(messages));
  if (contents.length === 0) return null;
  return generate({
    contents,
    systemInstruction: SYSTEM_INSTRUCTION,
    timeoutMs: CHAT_TIMEOUT_MS,
    label: "chat",
  });
}

/** Rewords an approved nudge text (4 s). Returns null if anything fails. */
export async function rewordNudge({ approvedText, lang }) {
  const raw = await generate({
    contents: [{ role: "user", parts: [{ text: buildNudgePrompt(approvedText, lang) }] }],
    timeoutMs: NUDGE_TIMEOUT_MS,
    label: "nudge",
  });
  return validateNudgeOutput(raw);
}
