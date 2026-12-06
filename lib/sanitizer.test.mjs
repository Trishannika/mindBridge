// Run with: node --test
import { test } from "node:test";
import assert from "node:assert/strict";
import { analyze, sanitize, detectPersonalInfo } from "./sanitizer.js";

const types = (text) => Object.fromEntries(analyze(text).findings.map((f) => [f.type, f.count]));

test("phone: Bangladeshi numbers (Latin and Bangla digits)", () => {
  assert.deepEqual(analyze("call 01712345678"), { clean: "call [phone]", findings: [{ type: "phone", count: 1 }] });
  assert.deepEqual(types("+8801712345678 or ০১৭১২৩৪৫৬৭৮"), { phone: 2 });
});

test("email", () => {
  assert.deepEqual(analyze("write to a.b@example.com"), { clean: "write to [email]", findings: [{ type: "email", count: 1 }] });
});

test("password-like lines keep the label and hide the value", () => {
  assert.equal(analyze("password: hunter2").clean, "password: [password]");
  assert.equal(analyze("pass:abc123").clean, "pass:[password]");
  assert.equal(analyze("PWD = s3cret!").clean, "PWD = [password]");
  assert.equal(analyze("পাসওয়ার্ড: ১২৩৪৫৬").clean, "পাসওয়ার্ড: [password]");
  assert.deepEqual(types("password: x and pass: y"), { password: 2 });
});

test("tokens: known prefixes and 32+ mixed letters and digits", () => {
  assert.equal(analyze("key AIzaSyA1b2C3d4E5f6G7h8I9j0KlmnOPqrstu").clean, "key [token]");
  assert.equal(analyze("sk-abcdef0123456789XYZ").clean, "[token]");
  assert.equal(analyze("t=9f8e7d6c5b4a39281706f5e4d3c2b1a0ff12").clean, "t=[token]");
  assert.deepEqual(types("ghp_abcdefghij0123456789ABCD"), { token: 1 });
});

test("ID labels followed by a number", () => {
  assert.equal(analyze("NID 1990123456789").clean, "NID [id]");
  assert.equal(analyze("student id: 20-201-045").clean, "student id: [id]");
  assert.equal(analyze("ID no. 4521").clean, "ID no. [id]");
  assert.equal(analyze("Roll no. 112").clean, "Roll no. [id]");
  assert.equal(analyze("আমার রোল ২৩৪").clean, "আমার রোল [id]");
  assert.deepEqual(types("roll 112, NID 1234567"), { id_number: 2 });
});

test("long digit sequences still become [number] (counted as id_number)", () => {
  assert.equal(sanitize("call 01712345678 or a@b.com, id 123456789"), "call [phone] or [email], id [number]");
  assert.deepEqual(types("ref 123456789"), { id_number: 1 });
});

test("several types in one text are all counted", () => {
  assert.deepEqual(types("01712345678, a@b.com, password: x, NID 1234567"), {
    phone: 1,
    email: 1,
    id_number: 1,
    password: 1,
  });
});

test("false positives: ordinary sentences, years and maths stay unchanged", () => {
  for (const text of [
    "I passed the exam in 2024.",
    "The pass rate is 80% and the compass points north.",
    "Bangladesh became independent in 1971.",
    "Meet in room 1234 at 10:30.",
    "Internationalization is a long word.",
    "I want to enroll 2024 courses.",
    "Solve x² − 5x + 6 = 0.",
    "Chapter 12, page 345, question 3.",
    "My identity matters; the ID card is at home.",
  ]) {
    assert.deepEqual(analyze(text), { clean: text, findings: [] }, text);
    assert.equal(detectPersonalInfo(text), false, text);
  }
});

test("empty and non-string input", () => {
  assert.deepEqual(analyze(""), { clean: "", findings: [] });
  assert.deepEqual(analyze(null), { clean: "", findings: [] });
  assert.equal(sanitize(undefined), "");
});
