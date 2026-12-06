// lib/appConfig.js
// Public, non-secret app settings for the browser (GET /api/config).
// Never includes the API key or any other secret.

import { geminiConfig } from "./gemini.js";

export const FALLBACK_LABEL = "Fallback mode";

/** "gemini-3.8-flash" -> "Gemini 3.8 Flash". "" for an empty name. */
export function formatModelLabel(model) {
  if (typeof model !== "string") return "";
  return model
    .trim()
    .replace(/^models\//, "")
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => (/^\d/.test(part) ? part : part.charAt(0).toUpperCase() + part.slice(1)))
    .join(" ");
}

/** ALLOW_IMAGE_UPLOAD="true" (case-insensitive, trimmed) AND not DEMO_ONLY. */
export function imagesAllowed(env = process.env) {
  const demoOnly = String(env.DEMO_ONLY ?? "").trim().toLowerCase() === "true" || geminiConfig(env).demoOnly;
  return !demoOnly && String(env.ALLOW_IMAGE_UPLOAD ?? "").trim().toLowerCase() === "true";
}

/** @returns {{ modelLabel: string, geminiEnabled: boolean, demoOnly: boolean, allowImages: boolean }} */
export function publicConfig(env = process.env) {
  const config = geminiConfig(env);
  const label = formatModelLabel(config.model);
  return {
    modelLabel: config.enabled && !config.demoOnly && label ? label : FALLBACK_LABEL,
    geminiEnabled: config.enabled,
    demoOnly: config.demoOnly,
    allowImages: imagesAllowed(env),
  };
}
