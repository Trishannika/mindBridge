// lib/responseStyle.js
// Response style presets (Settings). Presets only: no free text ever reaches
// the model from here. Shared by the browser (Settings, /api/chat body) and
// the server (validation, system instruction). The safety rules in
// SYSTEM_INSTRUCTION always take priority over the style.

export const STYLE_LENGTHS = Object.freeze(["short", "balanced", "detailed"]);
export const STYLE_TONES = Object.freeze(["friendly", "formal"]);
export const DEFAULT_STYLE = Object.freeze({ length: "balanced", tone: "friendly" });

const LENGTH_TEXT = {
  short: "Keep the answer short: about 60 to 100 words, still with a bold lead line.",
  balanced: "Use the normal answer length: about 120 to 300 words.",
  detailed: "Give a more detailed answer: up to about 450 words, with clear sections and a worked example.",
};
const TONE_TEXT = {
  friendly: "Use a warm, friendly tone.",
  formal: "Use a formal, neutral tone.",
};

/**
 * Validates the optional style fields of a /api/chat body.
 * Missing fields fall back to the defaults; any other value is invalid.
 * @returns {{ ok: true, value: { length: string, tone: string } } | { ok: false }}
 */
export function validateStyle({ length, tone } = {}) {
  const l = length === undefined || length === null ? DEFAULT_STYLE.length : length;
  const t = tone === undefined || tone === null ? DEFAULT_STYLE.tone : tone;
  if (!STYLE_LENGTHS.includes(l) || !STYLE_TONES.includes(t)) return { ok: false };
  return { ok: true, value: { length: l, tone: t } };
}

/** Browser side: a stored preference that is not a known preset becomes the default. */
export function normalizeStyle(style) {
  const r = validateStyle({ length: style?.length, tone: style?.tone });
  return r.ok ? r.value : { ...DEFAULT_STYLE };
}

/**
 * G8 "Learning support" (Settings). Missing -> on (default for academic
 * requests); only true / false are accepted.
 * @returns {{ ok: true, value: boolean } | { ok: false }}
 */
export function validateLearning(value) {
  if (value === undefined || value === null) return { ok: true, value: true };
  if (typeof value !== "boolean") return { ok: false };
  return { ok: true, value };
}

/** Fixed sentence for the system instruction (built only from the presets). */
export function styleInstruction(style) {
  const { length, tone } = normalizeStyle(style);
  return `Response style: ${LENGTH_TEXT[length]} ${TONE_TEXT[tone]}`;
}
