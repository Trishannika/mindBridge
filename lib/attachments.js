// lib/attachments.js
// Pure rules for chat attachments, shared by the browser and /api/chat.
// No I/O. Unit-tested in lib/attachments.test.mjs.
//
// Text files: .txt / .md / .csv, max 100 KB, text masked with analyze(), max 4000 characters.
// Images: input JPEG or PNG up to 4 MB, re-encoded in the browser to JPEG
// (longest side 1024px, quality 0.8; this drops EXIF/GPS). The server accepts
// only image/jpeg, decoded size up to 1.5 MB, one image, and only if allowImages.

import { analyze } from "./sanitizer.js";

export const TEXT_FILE_EXTENSIONS = [".txt", ".md", ".csv"];
export const MAX_TEXT_FILE_BYTES = 100 * 1024;
export const MAX_ATTACHMENT_CHARS = 4000;
export const MAX_ATTACHMENT_NAME = 120;

export const IMAGE_INPUT_TYPES = ["image/jpeg", "image/png"];
export const MAX_IMAGE_INPUT_BYTES = 4 * 1024 * 1024;
export const IMAGE_MAX_SIDE = 1024;
export const IMAGE_QUALITY = 0.8;
export const MAX_IMAGE_DECODED_BYTES = 1.5 * 1024 * 1024;

function extension(name) {
  const i = typeof name === "string" ? name.lastIndexOf(".") : -1;
  return i >= 0 ? name.slice(i).toLowerCase() : "";
}

/** Browser-side check of a picked text file. @returns {{ ok: true } | { ok: false, reason: "type" | "size" | "empty" }} */
export function checkTextFile({ name, size }) {
  if (!TEXT_FILE_EXTENSIONS.includes(extension(name))) return { ok: false, reason: "type" };
  if (!Number.isFinite(size) || size <= 0) return { ok: false, reason: "empty" };
  if (size > MAX_TEXT_FILE_BYTES) return { ok: false, reason: "size" };
  return { ok: true };
}

/** Browser-side check of a picked image. @returns {{ ok: true } | { ok: false, reason: "type" | "size" }} */
export function checkImageFile({ type, size }) {
  if (!IMAGE_INPUT_TYPES.includes(type)) return { ok: false, reason: "type" };
  if (!Number.isFinite(size) || size <= 0 || size > MAX_IMAGE_INPUT_BYTES) return { ok: false, reason: "size" };
  return { ok: true };
}

/**
 * Masks and truncates file text. Findings are counted on the FULL text, so a
 * phone number after character 4000 is still reported.
 * @returns {{ text: string, findings: {type: string, count: number}[], truncated: boolean }}
 */
export function prepareAttachmentText(raw) {
  const { clean, findings } = analyze(String(raw ?? ""));
  const truncated = clean.length > MAX_ATTACHMENT_CHARS;
  return { text: clean.slice(0, MAX_ATTACHMENT_CHARS), findings, truncated };
}

const FINDING_WORDS = {
  en: {
    phone: ["phone number", "phone numbers"],
    email: ["email", "emails"],
    id_number: ["ID number", "ID numbers"],
    card: ["card number", "card numbers"],
    password: ["password", "passwords"],
    token: ["access key", "access keys"],
  },
  bn: {
    phone: ["ফোন নম্বর", "ফোন নম্বর"],
    email: ["ইমেইল", "ইমেইল"],
    id_number: ["আইডি নম্বর", "আইডি নম্বর"],
    card: ["কার্ড নম্বর", "কার্ড নম্বর"],
    password: ["পাসওয়ার্ড", "পাসওয়ার্ড"],
    token: ["অ্যাক্সেস কী", "অ্যাক্সেস কী"],
  },
};

function joinList(items, and) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} ${and} ${items.at(-1)}`;
}

function findingParts(findings, lang) {
  if (!Array.isArray(findings) || findings.length === 0) return [];
  const words = FINDING_WORDS[lang] ?? FINDING_WORDS.en;
  return findings
    .filter((f) => words[f.type] && f.count > 0)
    .map((f) => {
      const [one, many] = words[f.type];
      return lang === "bn" ? `${toBnDigits(f.count)}টি ${f.count === 1 ? one : many}` : `${f.count} ${f.count === 1 ? one : many}`;
    });
}

/**
 * Rule 12: warning shown BEFORE a typed message with personal information is
 * sent. "" if none. The details are masked (lib/sanitizer.js) before Gemini.
 */
export function describeTypedFindings(findings, lang = "en") {
  const parts = findingParts(findings, lang);
  if (parts.length === 0) return "";
  return lang === "bn"
    ? `আপনার বার্তায় ${joinList(parts, "ও")} আছে। বার্তাটি Gemini-তে যাওয়ার আগে এগুলো লুকিয়ে ফেলা হবে। পড়াশোনার সাহায্যের জন্য এগুলো দরকার নেই, তাই চাইলে মুছে দিতে পারেন।`
    : `Your message contains ${joinList(parts, "and")}. These are hidden before the message goes to Gemini. They are not needed for study help, so you can also remove them.`;
}

/** Specific notice, e.g. "We found 1 phone number and 1 email and hid them before sending." "" if none. */
export function describeFindings(findings, lang = "en") {
  const parts = findingParts(findings, lang);
  if (parts.length === 0) return "";
  return lang === "bn"
    ? `ফাইলে ${joinList(parts, "ও")} পাওয়া গেছে; পাঠানোর আগে এগুলো লুকিয়ে ফেলা হয়েছে।`
    : `We found ${joinList(parts, "and")} and hid them before sending.`;
}

function toBnDigits(n) {
  return String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);
}

// Rule 13: file names that suggest private documents or personal photos.
// Checked in the browser when a file is picked, BEFORE anything is sent (also
// for files that are not supported, such as PDFs). Name only, never content.
const SENSITIVE_NAME_WORDS = {
  medical: [
    // Not "report" or "lab" alone: lab reports are ordinary coursework.
    "prescription", "prescriptions", "presc", "rx", "medical", "medicalreport", "diagnosis", "xray", "x-ray", "mri", "ctscan",
    "ultrasound", "bloodtest", "bloodreport", "hospital", "discharge", "clinic", "patient", "প্রেসক্রিপশন", "মেডিকেল",
  ],
  identity: [
    "passport", "nid", "nationalid", "national-id", "idcard", "id-card", "id", "birthcertificate", "birth", "license", "licence",
    "driving", "visa", "smartcard", "studentid", "admit", "admitcard", "transcript", "certificate", "marksheet", "cv", "resume",
    "পাসপোর্ট", "এনআইডি", "জন্মনিবন্ধন", "সার্টিফিকেট",
  ],
  financial: ["bank", "statement", "salary", "payslip", "invoice", "creditcard", "debitcard", "card", "bkash", "nagad", "cheque", "tax", "tin"],
  photo: ["selfie", "photo", "portrait", "pic", "me", "family", "ছবি"],
};

/**
 * Which kind of private file the NAME suggests, or null.
 * @returns {"medical" | "identity" | "financial" | "photo" | null}
 */
export function sensitiveFileName(name) {
  if (typeof name !== "string" || name.trim() === "") return null;
  const lower = name.toLowerCase().replace(/\.[a-z0-9]{1,5}$/, "");
  // Words split on anything that is not a letter (so "my_passport2.pdf" -> "my", "passport").
  const words = lower.split(/[^a-z\u0980-\u09FF]+/u).filter(Boolean);
  const joined = words.join("");
  for (const [kind, list] of Object.entries(SENSITIVE_NAME_WORDS)) {
    for (const w of list) {
      const key = w.replace(/[^a-z\u0980-\u09FF]/gu, "");
      if (words.includes(key)) return kind;
      // Multi-word names such as "birth_certificate", "id card", "national-id".
      if (key.length >= 6 && joined.includes(key)) return kind;
    }
  }
  return null;
}

function isPlainObject(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

/**
 * Server-side validation of { name, text }. Exactly these keys; text 1..4000 chars.
 * @returns {{ ok: true, value: { name: string, text: string } } | { ok: false }}
 */
export function validateAttachment(att) {
  if (!isPlainObject(att)) return { ok: false };
  const keys = Object.keys(att);
  if (keys.length !== 2 || !keys.includes("name") || !keys.includes("text")) return { ok: false };
  const { name, text } = att;
  if (typeof name !== "string" || name.length === 0 || name.length > MAX_ATTACHMENT_NAME) return { ok: false };
  if (!TEXT_FILE_EXTENSIONS.includes(extension(name))) return { ok: false };
  if (typeof text !== "string" || text.trim() === "" || text.length > MAX_ATTACHMENT_CHARS) return { ok: false };
  return { ok: true, value: { name, text } };
}

const BASE64_RE = /^[A-Za-z0-9+/]+={0,2}$/;

/** Decoded byte length of a base64 string (no decoding needed). */
export function base64DecodedBytes(data) {
  const padding = data.endsWith("==") ? 2 : data.endsWith("=") ? 1 : 0;
  return Math.floor((data.length * 3) / 4) - padding;
}

/**
 * Server-side validation of { mimeType: "image/jpeg", data }.
 * Rejected unless allowImages is true. JPEG only, decoded size <= 1.5 MB.
 * @returns {{ ok: true, value: { mimeType: string, data: string } } | { ok: false, reason: string }}
 */
export function validateImage(image, allowImages) {
  if (!allowImages) return { ok: false, reason: "images_off" };
  if (!isPlainObject(image)) return { ok: false, reason: "shape" };
  const keys = Object.keys(image);
  if (keys.length !== 2 || !keys.includes("mimeType") || !keys.includes("data")) return { ok: false, reason: "shape" };
  if (image.mimeType !== "image/jpeg") return { ok: false, reason: "type" };
  const { data } = image;
  if (typeof data !== "string" || data.length === 0 || data.length % 4 !== 0 || !BASE64_RE.test(data)) {
    return { ok: false, reason: "data" };
  }
  if (base64DecodedBytes(data) > MAX_IMAGE_DECODED_BYTES) return { ok: false, reason: "size" };
  // JPEG files start with FF D8 FF ("/9j/" in base64).
  if (!data.startsWith("/9j/")) return { ok: false, reason: "type" };
  return { ok: true, value: { mimeType: "image/jpeg", data } };
}
