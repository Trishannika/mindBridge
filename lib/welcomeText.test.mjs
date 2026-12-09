// Run with: node --test
// Welcome / About page (/welcome): figures only from the allowed list, every
// guideline G1 to G12 has a card with its anchor id, the comparison table
// starts with the guideline-based features, and the after-login redirect.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SURVEY_TAG, welcomeText as W } from "../data/welcomeText.js";
import { guidelines } from "../data/guidelines.js";
import { afterLoginPath, guidelineAnchor, safeNext } from "./welcome.js";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");

// Survey figures already approved in data/nudgeTexts.js, plus the fixed
// numbers that are not results: sample size (430), DASS-21, CSE 400, the
// emergency number 999, and the guideline ids 1 to 12.
const ALLOWED_FIGURES = ["59.9", "59.0", "55.0", "49.4", "39.2", "43.6", "54.9", "72.1", "82.7"];
const ALLOWED_OTHER = ["430", "21", "400", "999", ...Array.from({ length: 12 }, (_, i) => String(i + 1))];
const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

function allStrings(value, out = []) {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => allStrings(v, out));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => allStrings(v, out));
  return out;
}

test("every number in data/welcomeText.js is on the allowed list (no invented figure)", () => {
  const nudgeSrc = read("../data/nudgeTexts.js");
  for (const f of ALLOWED_FIGURES) assert.ok(nudgeSrc.includes(`${f}%`), `${f}% must be approved in data/nudgeTexts.js`);
  const allowed = new Set([...ALLOWED_FIGURES, ...ALLOWED_OTHER]);
  const strings = allStrings(W).concat(allStrings(SURVEY_TAG));
  for (const text of strings) {
    const latin = text.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));
    for (const n of latin.match(/\d+(?:\.\d+)?/g) ?? []) assert.ok(allowed.has(n), `number ${n} is not allowed: "${text}"`);
  }
});

test("every figure is a percentage with its meaning in BN and EN; the page shows 'Survey n=430' with each", () => {
  assert.equal(SURVEY_TAG.en, "Survey n=430");
  const figures = [...W.why.stats, ...W.basis.guidelines.map((g) => g.figure).filter(Boolean)];
  assert.ok(figures.length >= 9);
  for (const f of figures) {
    assert.match(f.value, /^\d+\.\d%$/);
    assert.ok(f.en && f.bn, f.value);
  }
  const page = read("../components/WelcomePage.js");
  // Both places that show figures print SURVEY_TAG next to them.
  assert.equal((page.match(/SURVEY_TAG\[lang\]/g) ?? []).length, 2);
});

test("every guideline G1 to G12 has a card with anchor id g1..g12, a title and 'Where you see it'", () => {
  const ids = W.basis.guidelines.map((g) => g.id);
  assert.deepEqual(ids, Array.from({ length: 12 }, (_, i) => `G${i + 1}`));
  for (const g of W.basis.guidelines) {
    assert.ok(g.en && g.bn && g.where.en && g.where.bn, g.id);
    // Same figure as the guidelines panel in the persona demos.
    assert.equal(g.figure?.value ?? null, guidelines[g.id].figure?.value ?? null, g.id);
  }
  const page = read("../components/WelcomePage.js");
  assert.match(page, /const anchor = g\.id\.toLowerCase\(\);/);
  assert.match(page, /id=\{anchor\}/);
  assert.match(page, /scroll-mt-20/);
  assert.equal(guidelineAnchor("#g9"), "g9");
  assert.equal(guidelineAnchor("#G12"), "g12");
  assert.equal(guidelineAnchor("#g13"), null);
  assert.equal(guidelineAnchor("#how"), null);
});

test("comparison table: guideline-based features come first, in the order of the brief", () => {
  const rows = W.compare.rows;
  const firstPlain = rows.findIndex((r) => r.guidelines.length === 0);
  assert.deepEqual(
    rows.slice(0, firstPlain).map((r) => r.guidelines),
    [["G9"], ["G8", "G2"], ["G3"], ["G4"]],
  );
  // The rest of the brief's list follows: transparency, G12, G6/G7, chats in the browser.
  assert.match(rows[firstPlain].en, /Why did I see this/);
  assert.ok(rows.some((r) => r.guidelines.join() === "G12"));
  assert.ok(rows.some((r) => r.guidelines.join() === "G6,G7"));
  assert.match(rows.at(-1).en, /browser/);
  for (const r of rows) assert.ok(r.en && r.bn && r.typical.en && r.typical.bn && r.ours.en && r.ours.bn);
  assert.equal(W.compare.typical.en, "Typical AI chatbot");
  assert.equal(W.compare.ours.en, "MindVero");
});

test("welcome texts: no emojis, no competitor names, no causal or benefit claims, footer and safety lines", () => {
  const all = allStrings(W).join("\n");
  assert.ok(!/\p{Extended_Pictographic}/u.test(all), "no emojis");
  assert.ok(!/chatgpt|openai|gemini|copilot|claude|bard|perplexity|deepseek|meta ai/i.test(all), "no product names");
  assert.ok(!/causes?|leads? to|results? in|improves?|healthier|boost/i.test(all.replace(/makes no claim about cause|healthier AI use/gi, "")), "no causal or benefit claims");
  assert.equal(W.footer.line.en, "Research prototype, CSE 400, University of Asia Pacific");
  assert.match(W.safety.emergency.en, /999/);
  assert.ok(W.safety.lines.some((l) => /not a counsellor/.test(l.en)));
  assert.ok(W.safety.lines.some((l) => /miss unusual wording/.test(l.en)));
  assert.equal(W.privacy.bullets.length, 3);
  assert.equal(W.how.steps.length, 4);
});

test("every login goes to /welcome; Skip and Start chatting continue to a safe ?next=", () => {
  assert.equal(afterLoginPath("/"), "/welcome");
  assert.equal(afterLoginPath(), "/welcome");
  assert.equal(afterLoginPath("/support"), "/welcome?next=%2Fsupport");
  // Never an outside site, the auth pages or a loop back to /welcome.
  for (const bad of ["//evil.example", "/\\evil","https://evil.example", "/login", "/register?x=1", "/welcome", "/welcome#g9", null]) {
    assert.equal(safeNext(bad), "/", String(bad));
    assert.equal(afterLoginPath(bad), "/welcome", String(bad));
  }
  assert.equal(safeNext("/privacy"), "/privacy");
  assert.equal(safeNext("/welcomeback"), "/welcomeback");
  const auth = read("../components/AuthPage.js");
  // Full navigation after sign-in, so the server reads the new session cookie.
  assert.match(auth, /window\.location\.assign\(afterLoginPath\(path\)\)/);
  assert.ok(!/mb_welcome_seen|markWelcomeSeen/.test(auth + read("../components/WelcomePage.js")), "no once-per-device flag");
  const page = read("../components/WelcomePage.js");
  assert.match(page, /router\.push\(safeNext\(new URLSearchParams\(window\.location\.search\)\.get\("next"\) \?\? "\/"\)\)/);
  // "About MindVero" in the sidebar reopens it.
  assert.match(read("../components/Sidebar.js"), /\{ key: "welcome", Icon: Info \}/);
});
