// lib/sanitizer.js
// Masks personal information before any text leaves the browser.
// Covers: Bangladeshi phone numbers (01XXXXXXXXX, +8801XXXXXXXXX),
// emails, and any digit sequence of 8 or more digits.
// Bangla digits (০-৯) are treated the same as 0-9.
// Not covered yet: names and addresses.

const D = "[0-9\\u09E6-\\u09EF]"; // one digit, Latin or Bangla

// Order matters: phone first, then email, then long numbers.
const PATTERNS = [
  {
    // +8801XXXXXXXXX, 8801XXXXXXXXX, 01XXXXXXXXX (optional space or dash after the 5th digit)
    source: `(?:\\+?(?:88|\\u09EE\\u09EE))?(?:01|\\u09E6\\u09E7)${D}{3}[-\\s]?${D}{6}`,
    mask: "[phone]",
  },
  {
    source: "[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}",
    mask: "[email]",
  },
  {
    source: `${D}{8,}`,
    mask: "[number]",
  },
];

/** True if the text seems to contain a phone number, email, or long number. */
export function detectPersonalInfo(text) {
  if (typeof text !== "string" || text === "") return false;
  return PATTERNS.some((p) => new RegExp(p.source).test(text));
}

/** Returns a copy of the text with personal information masked. */
export function sanitize(text) {
  if (typeof text !== "string") return "";
  return PATTERNS.reduce(
    (out, p) => out.replace(new RegExp(p.source, "g"), p.mask),
    text,
  );
}
