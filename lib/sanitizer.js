// lib/sanitizer.js
// Masks personal information before any text leaves the browser (and again on
// the server). Covers:
// - Bangladeshi phone numbers (01XXXXXXXXX, +8801XXXXXXXXX)       -> [phone]
// - emails                                                       -> [email]
// - password-like values ("password: ...", "pass:", "পাসওয়ার্ড: ") -> label kept, value [password]
// - API keys / tokens (AIza..., sk-..., ghp_..., or 32+ mixed letters and digits) -> [token]
// - ID labels followed by a number (NID, student id, ID no, roll) -> label kept, number [id]
// - "my password is x" (after the word password)                 -> value [password]
// - card-like numbers in groups of 4 ("4111 1111 1111 1111")      -> [card]
// - passport numbers after a label ("passport no A1234567")       -> [id] (3+ digits)
// - any other digit sequence of 8 or more digits                 -> [number]
// Bangla digits (০-৯) are treated the same as 0-9.
// Not covered yet: names and addresses.
//
// analyze(text) -> { clean, findings: [{ type, count }] }
// Finding types: phone, email, id_number, password, token.
// (A bare long number counts as id_number.)

const D = "[0-9\\u09E6-\\u09EF]"; // one digit, Latin or Bangla

// Order matters: each rule runs on the output of the previous one.
const RULES = [
  {
    type: "password",
    // "password: x", "pass = x", "pwd: x", "পাসওয়ার্ড: x". A colon or "=" is required,
    // so "I passed" or "pass rate" are not touched.
    source: "(\\b(?:password|passwd|passcode|pass|pwd)\\b|পাসওয়ার্ড|পাসওয়ার্ড)(\\s*[:=]\\s*)(\\S+)",
    flags: "gi",
    replace: (m, label, sep) => `${label}${sep}[password]`,
  },
  {
    type: "password",
    // "my password is x", "password was x", "পাসওয়ার্ড হলো x". Only after the word
    // password (not "pass", so "the pass is valid" is not touched).
    source:
      "(\\b(?:password|passwd|passcode)\\b|পাসওয়ার্ড|পাসওয়ার্ড)(\\s+(?:is|was|holo|hocche|হলো|হচ্ছে)\\s+)(?!\\[password\\])(\\S+?)(?=[.,;!?।]?(?:\\s|$))",
    flags: "giu",
    replace: (m, label, sep) => `${label}${sep}[password]`,
  },
  {
    type: "email",
    source: "[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}",
    flags: "g",
    replace: () => "[email]",
  },
  {
    type: "token",
    // Known key prefixes, or 32+ characters mixing letters and digits.
    source:
      "\\b(?:AIza[0-9A-Za-z_-]{20,}|sk-[0-9A-Za-z_-]{16,}|gh[pousr]_[0-9A-Za-z]{20,}|xox[abpr]-[0-9A-Za-z-]{10,}|(?=[0-9A-Za-z_-]*[A-Za-z])(?=[0-9A-Za-z_-]*[0-9])[0-9A-Za-z_-]{32,})",
    flags: "g",
    replace: () => "[token]",
  },
  {
    type: "card",
    // Card-like numbers written in groups: "4111 1111 1111 1111", "4111-1111-1111-1111".
    // Plain runs of 8+ digits are masked by the last rule.
    source: `(?<![0-9\\u09E6-\\u09EF])${D}{4}(?:[ -]${D}{4}){2}[ -]${D}{1,7}(?![0-9\\u09E6-\\u09EF])`,
    flags: "g",
    replace: () => "[card]",
  },
  {
    type: "phone",
    // +8801XXXXXXXXX, 8801XXXXXXXXX, 01XXXXXXXXX (optional space or dash after the 5th digit)
    source: `(?:\\+?(?:88|\\u09EE\\u09EE))?(?:01|\\u09E6\\u09E7)${D}{3}[-\\s]?${D}{6}`,
    flags: "g",
    replace: () => "[phone]",
  },
  {
    type: "id_number",
    // A label, then a number of 3+ digits: "NID 1234567", "student id: 20-201-045", "roll no. 112", "রোল ২৩৪".
    source: `(\\b(?:NID|national\\s+id|student\\s*id|id\\s*no\\.?|id\\s*number|roll(?:\\s*no\\.?)?)|এনআইডি|রোল(?:\\s*নং)?|আইডি\\s*নং)(\\s*(?:is\\s*)?[:#.\\-]?\\s*)(${D}[${D.slice(1, -1)}\\-/]{2,})`,
    flags: "gi",
    replace: (m, label, sep) => `${label}${sep}[id]`,
  },
  {
    type: "id_number",
    // "passport no A1234567", "passport number: BX0123456" (letters allowed in front).
    source: `(\\bpassport(?:\\s*(?:no\\.?|number))?|পাসপোর্ট(?:\\s*নং|\\s*নম্বর)?)(\\s*(?:is\\s*)?[:#.\\-]?\\s*)([A-Za-z]{0,2}${D}{6,9})`,
    flags: "giu",
    replace: (m, label, sep) => `${label}${sep}[id]`,
  },
  {
    type: "id_number",
    source: `${D}{8,}`,
    flags: "g",
    replace: () => "[number]",
  },
];

export const FINDING_TYPES = ["phone", "email", "id_number", "card", "password", "token"];

/**
 * @param {string} text
 * @returns {{ clean: string, findings: { type: string, count: number }[] }}
 */
export function analyze(text) {
  if (typeof text !== "string" || text === "") return { clean: "", findings: [] };
  const counts = {};
  let clean = text;
  for (const rule of RULES) {
    clean = clean.replace(new RegExp(rule.source, rule.flags), (...args) => {
      counts[rule.type] = (counts[rule.type] ?? 0) + 1;
      return rule.replace(...args);
    });
  }
  const findings = FINDING_TYPES.filter((type) => counts[type]).map((type) => ({ type, count: counts[type] }));
  return { clean, findings };
}

/** True if the text seems to contain personal information (any finding). */
export function detectPersonalInfo(text) {
  if (typeof text !== "string" || text === "") return false;
  return analyze(text).findings.length > 0;
}

/** Returns a copy of the text with personal information masked. */
export function sanitize(text) {
  if (typeof text !== "string") return "";
  return analyze(text).clean;
}
