// lib/helplines.js
// Pure display helper for the Support page (unit-tested in lib/helplines.test.mjs).
// An entry with no number shows the placeholder instead of any invented value.

import { DETAILS_PLACEHOLDER } from "../data/helplines.js";

function pick(value, lang) {
  if (!value) return "";
  if (typeof value === "string") return value;
  return value[lang] ?? value.en ?? "";
}

/** Formats "YYYY-MM-DD" as a readable date. Empty string if missing/invalid. */
export function formatCheckedOn(iso, lang = "en") {
  if (typeof iso !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/**
 * @returns {{ name: string, placeholder: string | null, number: string, tel: string,
 *   hours: string, note: string, source: string, checkedOn: string }}
 */
export function helplineView(entry, lang = "en") {
  const name = lang === "bn" && entry.nameBn ? entry.nameBn : entry.name;
  if (!entry.number) {
    return {
      name,
      placeholder: pick(DETAILS_PLACEHOLDER, lang),
      number: "",
      tel: "",
      hours: "",
      note: "",
      source: "",
      checkedOn: "",
    };
  }
  return {
    name,
    placeholder: null,
    number: entry.number,
    tel: entry.number.replace(/[^\d+]/g, ""),
    hours: pick(entry.hours, lang),
    note: pick(entry.note, lang),
    source: pick(entry.source, lang),
    checkedOn: formatCheckedOn(entry.checkedOn, lang),
  };
}
