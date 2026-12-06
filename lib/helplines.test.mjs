// Run with: node --test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { helplines, emergency, DETAILS_PLACEHOLDER } from "../data/helplines.js";
import { helplineView } from "./helplines.js";

const byId = (id) => helplines.find((h) => h.id === id);

test("every entry has a name and the expected fields", () => {
  for (const h of helplines) {
    assert.ok(typeof h.name === "string" && h.name.length > 0, h.id);
    for (const f of ["number", "hours", "note", "source", "checkedOn"]) assert.ok(f in h, `${h.id}.${f}`);
  }
});

test("Kaan Pete Roi, SHOJON and Moner Jotno have a number", () => {
  assert.equal(byId("kaan_pete_roi").number, "+880 9612-119911");
  assert.equal(byId("shojon").number, "09606-119900");
  assert.equal(byId("moner_jotno").number, "09643-262626");
});

test("DSW entry is empty and shows the placeholder", () => {
  const dsw = byId("uap_dsw");
  assert.equal(dsw.number, "");
  assert.equal(dsw.hours, "");
  assert.equal(dsw.room, "");
  const view = helplineView(dsw, "en");
  assert.equal(view.placeholder, "Details to be added by the research team.");
  assert.equal(view.number, "");
  assert.equal(helplineView(dsw, "bn").placeholder, DETAILS_PLACEHOLDER.bn);
  // The Support page renders entries through helplineView (and so the placeholder).
  const page = readFileSync(new URL("../app/support/page.js", import.meta.url), "utf8");
  assert.ok(page.includes("helplineView("));
  assert.ok(page.includes("view.placeholder"));
});

test("no helpline entry says certified", () => {
  const all = JSON.stringify({ helplines, emergency }).toLowerCase();
  assert.ok(!all.includes("certified"));
  assert.ok(!all.includes("certif"));
});

test("excluded services are not listed", () => {
  const all = JSON.stringify(helplines).toLowerCase();
  assert.ok(!all.includes("16263"));
  assert.ok(!all.includes("nimh"));
});

test("emergency box is 999 and kept separate", () => {
  assert.equal(emergency.number, "999");
  assert.ok(!helplines.some((h) => h.number === "999"));
});

test("checked date is shown only when checkedOn is set", () => {
  assert.equal(helplineView(byId("kaan_pete_roi"), "en").checkedOn, "4 December 2026");
  assert.equal(helplineView(byId("shojon"), "en").checkedOn, "");
  assert.equal(helplineView(byId("kaan_pete_roi"), "en").tel, "+8809612119911");
});
