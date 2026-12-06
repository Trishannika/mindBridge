// Run with: node --test
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  checkTextFile,
  checkImageFile,
  prepareAttachmentText,
  describeFindings,
  validateAttachment,
  validateImage,
  MAX_ATTACHMENT_CHARS,
  MAX_TEXT_FILE_BYTES,
  MAX_IMAGE_DECODED_BYTES,
} from "./attachments.js";

// A tiny valid-looking JPEG header in base64 ("/9j/" = FF D8 FF).
const JPEG = "/9j/4AAQSkZJRgABAQAAAQABAAD";
const jpegOfBytes = (bytes) => "/9j/" + "A".repeat(Math.ceil((bytes * 4) / 3 / 4) * 4 - 4);

test("text file type: only .txt, .md, .csv", () => {
  for (const name of ["notes.txt", "README.MD", "data.csv"]) assert.deepEqual(checkTextFile({ name, size: 10 }), { ok: true }, name);
  for (const name of ["a.pdf", "a.docx", "a.txt.exe", "noext", "a.html"]) {
    assert.deepEqual(checkTextFile({ name, size: 10 }), { ok: false, reason: "type" }, name);
  }
});

test("text file size: max 100 KB, not empty", () => {
  assert.equal(checkTextFile({ name: "a.txt", size: MAX_TEXT_FILE_BYTES }).ok, true);
  assert.deepEqual(checkTextFile({ name: "a.txt", size: MAX_TEXT_FILE_BYTES + 1 }), { ok: false, reason: "size" });
  assert.deepEqual(checkTextFile({ name: "a.txt", size: 0 }), { ok: false, reason: "empty" });
});

test("file text is masked and truncated to 4000 characters", () => {
  const raw = "call 01712345678. " + "x".repeat(5000) + " mail a@b.com";
  const r = prepareAttachmentText(raw);
  assert.equal(r.text.length, MAX_ATTACHMENT_CHARS);
  assert.equal(r.truncated, true);
  assert.ok(r.text.startsWith("call [phone]."));
  // Findings count the whole file, also beyond the 4000 limit.
  assert.deepEqual(r.findings, [
    { type: "phone", count: 1 },
    { type: "email", count: 1 },
  ]);
  assert.deepEqual(prepareAttachmentText("short notes"), { text: "short notes", findings: [], truncated: false });
});

test("specific findings notice (EN and BN)", () => {
  assert.equal(
    describeFindings([{ type: "phone", count: 1 }, { type: "email", count: 1 }], "en"),
    "We found 1 phone number and 1 email and hid them before sending.",
  );
  assert.equal(
    describeFindings([{ type: "phone", count: 2 }, { type: "password", count: 1 }, { type: "id_number", count: 1 }], "en"),
    "We found 2 phone numbers, 1 password and 1 ID number and hid them before sending.",
  );
  assert.ok(describeFindings([{ type: "email", count: 1 }], "bn").includes("১টি ইমেইল"));
  assert.equal(describeFindings([], "en"), "");
});

test("server attachment validation: shape, extension and the 4000 limit", () => {
  assert.equal(validateAttachment({ name: "a.txt", text: "hello" }).ok, true);
  assert.equal(validateAttachment({ name: "a.txt", text: "x".repeat(MAX_ATTACHMENT_CHARS) }).ok, true);
  assert.equal(validateAttachment({ name: "a.txt", text: "x".repeat(MAX_ATTACHMENT_CHARS + 1) }).ok, false);
  assert.equal(validateAttachment({ name: "a.pdf", text: "hello" }).ok, false);
  assert.equal(validateAttachment({ name: "a.txt", text: "" }).ok, false);
  assert.equal(validateAttachment({ name: "a.txt", text: "hi", extra: 1 }).ok, false);
  assert.equal(validateAttachment("a.txt").ok, false);
  assert.equal(validateAttachment(null).ok, false);
});

test("browser image check: JPEG or PNG, max 4 MB", () => {
  assert.equal(checkImageFile({ type: "image/jpeg", size: 1000 }).ok, true);
  assert.equal(checkImageFile({ type: "image/png", size: 1000 }).ok, true);
  assert.deepEqual(checkImageFile({ type: "image/gif", size: 1000 }), { ok: false, reason: "type" });
  assert.deepEqual(checkImageFile({ type: "image/heic", size: 1000 }), { ok: false, reason: "type" });
  assert.deepEqual(checkImageFile({ type: "image/jpeg", size: 4 * 1024 * 1024 + 1 }), { ok: false, reason: "size" });
});

test("server image validation: rejected when images are off", () => {
  assert.deepEqual(validateImage({ mimeType: "image/jpeg", data: JPEG + "A" }, false), { ok: false, reason: "images_off" });
});

test("server image validation: JPEG only", () => {
  const ok = validateImage({ mimeType: "image/jpeg", data: "/9j/4AAQ" }, true);
  assert.equal(ok.ok, true);
  assert.equal(validateImage({ mimeType: "image/png", data: "/9j/4AAQ" }, true).reason, "type");
  // Declared JPEG but PNG bytes ("iVBO" = 89 50 4E 47).
  assert.equal(validateImage({ mimeType: "image/jpeg", data: "iVBORw0K" }, true).reason, "type");
  assert.equal(validateImage({ mimeType: "image/jpeg", data: "not base64!" }, true).reason, "data");
  assert.equal(validateImage({ mimeType: "image/jpeg", data: "/9j/4AAQ", name: "x" }, true).reason, "shape");
  assert.equal(validateImage([{ mimeType: "image/jpeg", data: "/9j/4AAQ" }], true).reason, "shape");
});

test("server image validation: decoded size max 1.5 MB", () => {
  assert.equal(validateImage({ mimeType: "image/jpeg", data: jpegOfBytes(MAX_IMAGE_DECODED_BYTES - 3) }, true).ok, true);
  assert.equal(validateImage({ mimeType: "image/jpeg", data: jpegOfBytes(MAX_IMAGE_DECODED_BYTES + 3) }, true).reason, "size");
});
