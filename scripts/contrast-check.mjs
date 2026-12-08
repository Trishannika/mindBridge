// scripts/contrast-check.mjs
// WCAG contrast check for the design tokens in app/globals.css, light and
// dark. Reads the :root and [data-theme="dark"] blocks, resolves var() aliases, blends
// semi-transparent colours over the surface they sit on, and checks every
// text / background pair the app uses: 4.5:1 for text, 3:1 for large text,
// icons, focus rings and input borders. Exits with code 1 if any pair fails.
// Runs before every build ("prebuild" in package.json) and in node --test
// (lib/designTokens.test.mjs).
//   node scripts/contrast-check.mjs          -> table of every pair
//   node scripts/contrast-check.mjs --quiet  -> only failures

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const CSS_PATH = new URL("../app/globals.css", import.meta.url);

/** Custom properties declared directly in a block that starts with `selector {`. */
function block(css, selector) {
  const start = css.indexOf(`${selector} {`);
  if (start === -1) throw new Error(`no ${selector} block in globals.css`);
  let depth = 0;
  let i = css.indexOf("{", start);
  const from = i + 1;
  for (; i < css.length; i++) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}" && --depth === 0) break;
  }
  const body = css.slice(from, i).replace(/\/\*[^]*?\*\//g, "");
  const vars = {};
  for (const m of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) vars[m[1]] = m[2].trim();
  return vars;
}

export function themes(css = readFileSync(CSS_PATH, "utf8")) {
  const light = block(css, ":root");
  const dark = { ...light, ...block(css, "[data-theme=\"dark\"]") };
  return { light, dark };
}

/** "#rrggbb" | "#rgb" | "rgb(r g b / a)" -> [r, g, b, a]. */
export function parseColour(value) {
  const v = value.trim().toLowerCase();
  let m = v.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/);
  if (m) {
    const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1];
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(1);
  }
  m = v.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)\s*(?:[/,]\s*([\d.]+%?))?\s*\)$/);
  if (m) {
    const a = m[4] === undefined ? 1 : m[4].endsWith("%") ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
    return [+m[1], +m[2], +m[3], a];
  }
  throw new Error(`not a colour: ${value}`);
}

/** Value of a token with var() aliases resolved. */
export function resolve(vars, name, seen = new Set()) {
  if (seen.has(name)) throw new Error(`alias loop at ${name}`);
  seen.add(name);
  const raw = vars[name];
  if (raw === undefined) throw new Error(`unknown token ${name}`);
  const alias = raw.match(/^var\((--[\w-]+)\)$/);
  return alias ? resolve(vars, alias[1], seen) : raw;
}

const over = (fg, bg) => {
  const a = fg[3];
  return [0, 1, 2].map((i) => fg[i] * a + bg[i] * (1 - a)).concat(1);
};

function luminance([r, g, b]) {
  const lin = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function ratio(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/** Solid colour of a background token (translucent ones over --bg, or over `base`). */
function surface(vars, name, base = "--bg") {
  const c = parseColour(resolve(vars, name));
  return c[3] < 1 ? over(c, surface(vars, base)) : c;
}

const ALL_SURFACES = ["--bg", "--surface-1", "--surface-2", "--surface-3"];
const READING = [...ALL_SURFACES, "--user-bubble", "--nudge-bg", "--support-bg"];

// [foreground, backgrounds, minimum, note]. Backgrounds as "token" or
// "token@base" (a translucent token over another surface).
export const PAIRS = [
  ["--text", [...READING, "--accent-soft", "--accent-soft@--surface-1", "--danger-soft", "--code-bg"], 4.5, "body text"],
  ["--bot-text", ["--bg"], 4.5, "bot reply"],
  ["--text-muted", [...READING, "--accent-soft"], 4.5, "secondary text"],
  ["--text-faint", ["--bg", "--surface-1", "--surface-2"], 4.5, "helper text"],
  ["--code-text", ["--code-bg"], 4.5, "code"],
  ["--accent", ["--bg", "--surface-1", "--surface-2", "--accent-soft", "--accent-soft@--surface-1", "--nudge-bg", "--support-bg"], 4.5, "links, teal text"],
  ["--danger", ["--bg", "--surface-1", "--danger-soft", "--danger-soft@--surface-1"], 4.5, "danger text"],
  ["--warning", ["--bg", "--surface-1", "--warning-soft"], 4.5, "warning text"],
  ["--success", ["--bg", "--surface-1"], 4.5, "success text"],
  ["--info", ["--bg", "--surface-1"], 4.5, "info text"],
  ["--accent-contrast", ["--accent", "--accent-hover"], 4.5, "text on teal buttons"],
  ["--danger-contrast", ["--danger-fill", "--danger-fill-hover"], 4.5, "text on danger buttons"],
  ["--toast-fg", ["--toast-bg"], 4.5, "toast"],
  ["--accent", ["--bg", "--surface-1", "--surface-2", "--surface-3"], 3, "focus ring, icons"],
  ["--border-strong", ["--bg", "--surface-1"], 3, "input borders"],
  ["--support-border", ["--bg"], 3, "Support card border"],
  ["--danger-border", ["--bg", "--surface-1"], 3, "Urgent help border"],
];

/** @returns {{ theme, fg, bg, ratio, min, ok, note }[]} */
export function checkAll(css) {
  const out = [];
  for (const [theme, vars] of Object.entries(themes(css))) {
    for (const [fg, bgs, min, note] of PAIRS) {
      for (const spec of bgs) {
        const [bgName, base] = spec.split("@");
        const bg = surface(vars, bgName, base ?? "--bg");
        let f = parseColour(resolve(vars, fg));
        if (f[3] < 1) f = over(f, bg);
        const r = ratio(f, bg);
        out.push({ theme, fg, bg: spec, ratio: Math.round(r * 100) / 100, min, ok: r >= min, note });
      }
    }
  }
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const quiet = process.argv.includes("--quiet");
  const rows = checkAll();
  const failed = rows.filter((r) => !r.ok);
  for (const r of quiet ? failed : rows) {
    console.log(`${r.ok ? "ok  " : "FAIL"} ${r.theme.padEnd(5)} ${r.fg.padEnd(18)} on ${r.bg.padEnd(26)} ${r.ratio.toFixed(2).padStart(6)} (min ${r.min}) ${r.note}`);
  }
  console.log(`contrast-check: ${rows.length - failed.length}/${rows.length} pairs pass`);
  if (failed.length > 0) process.exit(1);
}
