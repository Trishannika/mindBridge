// Run with: node --test
// Theme default (dark), the inline boot script, the Logo lockup and the
// tagline strings. Colours and contrast: lib/designTokens.test.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BOOT_SCRIPT, DEFAULT_THEME, THEME_KEY, nextTheme, resolveTheme, themePrefFrom } from "./theme.js";
import { brandText, taglineFor } from "../data/brandText.js";
import Logo, { Wordmark } from "../components/Logo.js";
import { checkAll } from "../scripts/contrast-check.mjs";

/** Runs the boot script against a fake <html>, localStorage and matchMedia. */
function boot({ stored = {}, systemDark = false } = {}) {
  const attrs = {};
  const style = { setProperty() {} };
  const html = { setAttribute: (k, v) => (attrs[k] = v), style, lang: "en" };
  const env = {
    document: { documentElement: html },
    localStorage: { getItem: (k) => (k in stored ? JSON.stringify(stored[k]) : null) },
    matchMedia: (q) => ({ matches: q.includes("dark") ? systemDark : !systemDark }),
  };
  new Function("document", "localStorage", "matchMedia", BOOT_SCRIPT)(env.document, env.localStorage, env.matchMedia);
  return { theme: attrs["data-theme"], html };
}

test("default theme is dark with empty storage, also when the device prefers light", () => {
  assert.equal(DEFAULT_THEME, "dark");
  assert.equal(THEME_KEY, "mindbridge.theme"); // existing key kept
  assert.equal(themePrefFrom(null), "dark");
  assert.equal(themePrefFrom("nonsense"), "dark");
  assert.equal(resolveTheme(null, false), "dark");
  assert.equal(boot({ systemDark: false }).theme, "dark");
  assert.equal(boot({ systemDark: true }).theme, "dark");
});

test("the stored choice is respected; System follows the device only when picked", () => {
  assert.equal(boot({ stored: { [THEME_KEY]: "light" }, systemDark: true }).theme, "light");
  assert.equal(boot({ stored: { [THEME_KEY]: "dark" }, systemDark: false }).theme, "dark");
  assert.equal(boot({ stored: { [THEME_KEY]: "system" }, systemDark: false }).theme, "light");
  assert.equal(boot({ stored: { [THEME_KEY]: "system" }, systemDark: true }).theme, "dark");
  assert.equal(resolveTheme("light", true), "light");
  assert.equal(nextTheme("dark"), "light");
  assert.equal(nextTheme("light"), "dark");
  // Language still applied by the same script.
  assert.equal(boot({ stored: { "mindbridge.lang": "bn" } }).html.lang, "bn");
});

test("the inline script sets data-theme in <head>, before the body renders", () => {
  const layout = readFileSync(new URL("../app/layout.js", import.meta.url), "utf8");
  const head = layout.indexOf("<head>");
  const script = layout.indexOf("__html: BOOT_SCRIPT");
  const body = layout.indexOf("<body>");
  assert.ok(head > -1 && script > head && body > script, "boot script inside <head>, before <body>");
  assert.match(layout, /data-theme="dark"/); // first paint is dark even before the script
  assert.match(BOOT_SCRIPT, /setAttribute\("data-theme"/);
  assert.match(layout, /title: brandText\.pageTitle/);
  assert.equal(brandText.pageTitle, "MindVero · Stay true to your mind");
  // The theme toggle uses the store; nothing else writes the theme key.
  const toggle = readFileSync(new URL("../components/ThemeToggle.js", import.meta.url), "utf8");
  assert.match(toggle, /actions\.setThemePref/);
  assert.match(toggle, /themeToLight/);
});

test("Logo: full shows both tagline lines, compact only line 1, the mark alone none", () => {
  for (const lang of ["en", "bn"]) {
    const { line1, line2 } = taglineFor(lang);
    const full = renderToStaticMarkup(createElement(Logo, { variant: "full", lang }));
    assert.equal((full.match(/data-tagline="/g) ?? []).length, 2, `${lang} full`);
    assert.ok(full.includes(line1) && full.includes(line2), `${lang} full text`);
    const compact = renderToStaticMarkup(createElement(Logo, { variant: "compact", lang }));
    assert.equal((compact.match(/data-tagline="/g) ?? []).length, 1, `${lang} compact`);
    assert.ok(compact.includes(line1) && !compact.includes(line2), `${lang} compact text`);
    assert.match(compact, /max-\[359px\]:hidden/); // hidden on very narrow screens
    const mark = renderToStaticMarkup(createElement(Logo, {}));
    assert.doesNotMatch(mark, /data-tagline/);
    assert.match(mark, /^<svg/);
  }
});

test("wordmark: Sora, 'Mind' light/regular in the text colour, 'Vero' bold in the accent, tight tracking", () => {
  const html = renderToStaticMarkup(createElement(Wordmark, { size: "md", as: "h1", srSuffix: " Companion" }));
  assert.match(html, /^<h1/);
  assert.match(html, /font-wordmark/);
  assert.match(html, /tracking-\[-0\.02em\]/);
  assert.match(html, /<span class="font-light text-fg">Mind<\/span><span class="font-bold text-accent">Vero<\/span>/);
  assert.match(html, /sr-only">\s?Companion/);
  assert.match(renderToStaticMarkup(createElement(Wordmark, { size: "sm" })), /text-\[20px\][^>]*><span class="font-normal/);
  assert.match(renderToStaticMarkup(createElement(Wordmark, { size: "lg" })), /text-\[44px\]/);
  const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.match(css, /--font-wordmark: var\(--font-sora\)/);
  const layout = readFileSync(new URL("../app/layout.js", import.meta.url), "utf8");
  assert.match(layout, /Sora\(\{/);
});

test("tagline strings exist in EN and BN, in one place", () => {
  assert.equal(brandText.tagline.en, "Stay true to your mind");
  assert.equal(brandText.trust.en, "A sense of trust");
  assert.equal(brandText.tagline.bn, "নিজের মনের প্রতি সত্য থাকুন");
  assert.equal(brandText.trust.bn, "বিশ্বাসের অনুভূতি");
  assert.deepEqual(taglineFor("xx"), taglineFor("en"));
  // No other file spells the tagline out.
  for (const f of ["components/Logo.js", "components/AuthPage.js", "components/WelcomePage.js", "components/ChatView.js", "components/Sidebar.js"]) {
    const src = readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
    assert.doesNotMatch(src, /Stay true to your mind|A sense of trust/i, f);
  }
});

test("contrast passes in both themes", () => {
  const rows = checkAll();
  for (const theme of ["light", "dark"]) assert.ok(rows.some((r) => r.theme === theme), theme);
  assert.deepEqual(rows.filter((r) => !r.ok).map((r) => `${r.theme} ${r.fg}/${r.bg} ${r.ratio}`), []);
});
