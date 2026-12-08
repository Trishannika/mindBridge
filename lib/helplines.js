// lib/helplines.js
// Pure display helper for the Support page (unit-tested in lib/helplines.test.mjs).
// An entry with no number shows the placeholder instead of any invented value.

import { DETAILS_PLACEHOLDER, emergency, helplines as allHelplines } from "../data/helplines.js";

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

/**
 * Helplines shown INLINE on the Support card for the self-harm categories.
 * Only verified entries with no empty field that matters: a number AND a
 * "checked on" date. Entries with an empty number or no check date are skipped
 * (they stay on the Support page with the placeholder). 999 comes first.
 * @returns {{ emergency: { name: string, number: string, tel: string },
 *   lines: ReturnType<typeof helplineView>[] }}
 */
export function inlineHelplines(lang = "en", list = allHelplines) {
  return {
    emergency: { name: pick(emergency.name, lang), number: emergency.number, tel: emergency.number },
    lines: list.filter((e) => e.number && e.checkedOn).map((e) => helplineView(e, lang)),
  };
}

// The university support service entry (data/helplines.js). Its details stay
// empty until the project owner provides them.
export const CAMPUS_HELPLINE_ID = "uap_dsw";

/**
 * The university support service, only when it has a verified number and a
 * check date (same rule as inlineHelplines). Otherwise null.
 * @returns {ReturnType<typeof helplineView> | null}
 */
export function campusSupport(lang = "en", list = allHelplines) {
  const entry = list.find((e) => e.id === CAMPUS_HELPLINE_ID);
  return entry && entry.number && entry.checkedOn ? helplineView(entry, lang) : null;
}
