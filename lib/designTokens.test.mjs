// Run with: node --test
// Design system guard: every colour comes from the tokens in app/globals.css.
// - no hex / rgb / hsl colour and no Tailwind palette colour class (bg-white,
//   text-amber-900, ...) in components/ or app/ outside app/globals.css and
//   the logo SVG (app/icon.svg, the favicon, which cannot read CSS variables);
// - every text / background token pair passes WCAG AA (scripts/contrast-check.mjs);
// - the spec token names exist in light and dark.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { checkAll, themes } from "../scripts/contrast-check.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const ALLOWED = new Set(["app/globals.css", "app/icon.svg"]);

function files(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...files(p));
    else if (/\.(js|jsx|mjs|ts|tsx|css|svg)$/.test(name)) out.push(p);
  }
  return out;
}

const HEX = /(?<![\w&/])#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/;
const FUNC = /\b(?:rgba?|hsla?|oklch|lab|lch)\(/;
const PALETTE =
  /\b(?:bg|text|border|from|via|to|ring|fill|stroke|outline|decoration|divide|shadow|caret|accent|placeholder)-(?:white|black|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3})\b/;

test("no hard-coded colour in components/ or app/ outside globals.css and the logo SVG", () => {
  const found = [];
  for (const dir of ["components", "app"]) {
    for (const file of files(join(ROOT, dir))) {
      const rel = relative(ROOT, file).replaceAll("\\", "/");
      if (ALLOWED.has(rel)) continue;
      readFileSync(file, "utf8")
        .split("\n")
        .forEach((line, i) => {
          const code = line.replace(/^\s*(\/\/|\*|\/\*).*$/, ""); // comments may mention colours
          for (const re of [HEX, FUNC, PALETTE]) {
            const m = code.match(re);
            if (m) found.push(`${rel}:${i + 1}: ${m[0]}`);
          }
        });
    }
  }
  assert.deepEqual(found, []);
});

test("WCAG AA: every text / background token pair passes (4.5:1 text, 3:1 large text and icons)", () => {
  const rows = checkAll();
  assert.ok(rows.length > 100, String(rows.length));
  const failed = rows.filter((r) => !r.ok).map((r) => `${r.theme} ${r.fg} on ${r.bg}: ${r.ratio} < ${r.min}`);
  assert.deepEqual(failed, []);
});

test("the design tokens exist in light and dark; dark surfaces are tinted, never pure black", () => {
  const NAMES = [
    "--bg", "--surface-1", "--surface-2", "--surface-3", "--border", "--border-strong",
    "--text", "--text-muted", "--text-faint", "--accent", "--accent-hover", "--accent-soft",
    "--accent-contrast", "--danger", "--danger-soft", "--warning", "--success", "--info",
    "--user-bubble", "--bot-text", "--nudge-bg", "--nudge-border", "--support-bg", "--support-border",
  ];
  const { light, dark } = themes();
  for (const n of NAMES) {
    assert.ok(light[n], `light ${n}`);
    assert.ok(dark[n], `dark ${n}`);
  }
  for (const n of ["--bg", "--surface-1", "--surface-2", "--surface-3"]) assert.notEqual(dark[n].toLowerCase(), "#000000", n);
  const css = readFileSync(join(ROOT, "app/globals.css"), "utf8");
  for (const n of ["--space-1", "--space-10", "--radius-sm", "--radius-xl", "--radius-pill", "--dur-fast", "--dur-slow", "--ease"]) {
    assert.match(css, new RegExp(`${n}:`), n);
  }
  assert.match(css, /prefers-reduced-motion/);
  // The build runs the contrast check first.
  const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
  assert.match(pkg.scripts.prebuild, /contrast-check/);
});
