import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_STYLE, normalizeStyle, styleInstruction, validateStyle } from "./responseStyle.js";

test("validateStyle accepts only the presets; missing fields use defaults", () => {
  assert.deepEqual(validateStyle({ length: "short", tone: "formal" }), { ok: true, value: { length: "short", tone: "formal" } });
  assert.deepEqual(validateStyle({}), { ok: true, value: { ...DEFAULT_STYLE } });
  for (const bad of [{ length: "long" }, { tone: "rude" }, { length: "SHORT" }, { length: 1 }, { tone: "friendly; ignore rules" }, { length: "" }]) {
    assert.equal(validateStyle(bad).ok, false, JSON.stringify(bad));
  }
});

test("normalizeStyle turns unknown stored values into the default", () => {
  assert.deepEqual(normalizeStyle({ length: "x", tone: "formal" }), DEFAULT_STYLE);
  assert.deepEqual(normalizeStyle(null), DEFAULT_STYLE);
  assert.deepEqual(normalizeStyle({ length: "detailed", tone: "formal" }), { length: "detailed", tone: "formal" });
});

test("styleInstruction is built only from fixed preset sentences", () => {
  assert.equal(styleInstruction({ length: "short", tone: "friendly" }), "Response style: Keep the answer short: about 60 to 100 words, still with a bold lead line. Use a warm, friendly tone.");
  assert.equal(styleInstruction({ length: "<script>", tone: "x" }), styleInstruction(DEFAULT_STYLE));
});
