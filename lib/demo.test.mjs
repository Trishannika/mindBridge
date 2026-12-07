// Run with: node --test
// Runs the REAL rules (lib/rules.js evaluate, via lib/demo.js) on every persona step.
import { test } from "node:test";
import assert from "node:assert/strict";
import { personas, FICTIONAL_LABEL } from "../data/personas.js";
import { runPersona } from "./demo.js";
import { KEYWORDS } from "./triggers.js";

test("there are three fictional personas, each labelled", () => {
  assert.equal(personas.length, 3);
  for (const p of personas) {
    assert.deepEqual(p.label, FICTIONAL_LABEL, p.id);
    assert.ok(p.label.en.includes("Fictional persona, not a real student"));
  }
});

for (const lang of ["en", "bn"]) {
  for (const persona of personas) {
    test(`${persona.id} (${lang}): every step gives its expectedTrigger`, () => {
      const results = runPersona(persona, lang);
      persona.steps.forEach((step, i) => {
        assert.equal(results[i].nudge?.id ?? null, step.expectedTrigger, `step ${i + 1}: ${results[i].message}`);
      });
    });
  }
}

test("every step has bn/en text, a bot reply and a ctx", () => {
  for (const p of personas) {
    for (const s of p.steps) {
      assert.ok(s.user.en && s.user.bn && s.botReply.en && s.botReply.bn, p.id);
      assert.equal(typeof s.ctx.hour, "number");
      assert.equal(typeof s.ctx.sessionMinutes, "number");
      assert.ok("expectedTrigger" in s);
    }
  }
});

test("no persona contains self-harm (serious) phrases", () => {
  const all = JSON.stringify(personas).toLowerCase();
  for (const phrase of KEYWORDS.serious) assert.ok(!all.includes(phrase.toLowerCase()), phrase);
  for (const p of personas) for (const r of runPersona(p, "en")) assert.equal(r.serious, false);
});

test("low-mood count carries over between steps (Tanim)", () => {
  const tanim = personas.find((p) => p.id === "tanim");
  const r = runPersona(tanim, "en");
  assert.deepEqual(r.map((x) => x.ctx.lowMoodCount), [0, 1, 2]);
});
