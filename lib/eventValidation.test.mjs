// Run with: node --test
import { test } from "node:test";
import assert from "node:assert/strict";
import { validateEvent, validateDelete, TRIGGER_IDS, ACTIONS } from "./eventValidation.js";

const UUID = "3f2b8c1e-9a4d-4c7b-8e21-5d6f7a8b9c0d";

test("valid event is accepted and only the three fields are returned", () => {
  for (const triggerId of ["direct_answer", "break", "personal_info", "support"]) {
    for (const action of ["shown", "thanks", "not_now", "why"]) {
      const r = validateEvent({ sessionId: UUID, triggerId, action });
      assert.deepEqual(r, { ok: true, value: { sessionId: UUID, triggerId, action } });
    }
  }
});

test("trigger ids come from lib/triggers.js", () => {
  assert.deepEqual([...TRIGGER_IDS].sort(), ["break", "check_in", "diagnosis_request", "direct_answer", "direct_answer_repeat", "emotional_reliance", "help_request", "medicine_question", "personal_info", "support"]);
  assert.deepEqual([...ACTIONS], ["shown", "thanks", "not_now", "why"]);
});

test("extra field is rejected", () => {
  for (const extra of [{ text: "hello" }, { ip: "1.2.3.4" }, { createdAt: "2026-01-01" }, { synthetic: true }]) {
    assert.deepEqual(validateEvent({ sessionId: UUID, triggerId: "break", action: "shown", ...extra }), { ok: false });
  }
});

test("missing field is rejected", () => {
  assert.deepEqual(validateEvent({ sessionId: UUID, triggerId: "break" }), { ok: false });
});

test("bad trigger is rejected", () => {
  for (const triggerId of ["unknown", "", "BREAK", null, 1, "__proto__"]) {
    assert.deepEqual(validateEvent({ sessionId: UUID, triggerId, action: "shown" }), { ok: false }, String(triggerId));
  }
});

test("bad action is rejected", () => {
  for (const action of ["click", "", "Thanks", null, "notnow"]) {
    assert.deepEqual(validateEvent({ sessionId: UUID, triggerId: "support", action }), { ok: false }, String(action));
  }
});

test("bad uuid is rejected", () => {
  for (const sessionId of ["", "abc", "student@example.com", "01712345678", `${UUID}x`, UUID.replaceAll("-", ""), 123, null]) {
    assert.deepEqual(validateEvent({ sessionId, triggerId: "break", action: "shown" }), { ok: false }, String(sessionId));
  }
});

test("non-object bodies are rejected", () => {
  for (const body of [undefined, null, "x", 1, [], [UUID, "break", "shown"]]) {
    assert.deepEqual(validateEvent(body), { ok: false });
  }
});

test("delete body: exactly { sessionId }", () => {
  assert.deepEqual(validateDelete({ sessionId: UUID }), { ok: true, value: { sessionId: UUID } });
  assert.deepEqual(validateDelete({ sessionId: UUID, all: true }), { ok: false });
  assert.deepEqual(validateDelete({ sessionId: "nope" }), { ok: false });
  assert.deepEqual(validateDelete({}), { ok: false });
});
