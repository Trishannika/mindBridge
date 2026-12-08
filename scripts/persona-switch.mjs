// scripts/persona-switch.mjs
// Browser check of the login page restore and persona switching. Same setup
// as scripts/screenshots.mjs: playwright-core with the installed Chrome
// (channel "chrome"), never downloads a browser. Start the app first
// (npm run build && npm start, with a test AUTH_SECRET and MONGODB_URI=""),
// then:
//   node scripts/persona-switch.mjs [baseUrl]   (default http://localhost:3000)
// Steps (FICTIONAL personas only, no database user, nothing sent to Gemini):
//   1. /login: screenshot, check the Cache-Control header.
//   2. Click Trisha, the app opens, press Back: all three persona cards must
//      be enabled (not loading) and the "signed in" banner must show.
//   3. Click Karima: the chat list must show Karima's demo chats, none of Trisha's.
//   4. In the app, "Switch persona" (client-side link) -> /login: cards
//      enabled; click Tanim: only Tanim's chats.
// Screenshots go to .screenshots/persona-switch/. Exit code 1 on any failure.

import { mkdir } from "node:fs/promises";
import { chromium } from "playwright-core";
import { personaDemos } from "../data/personaDemos.js";

const BASE = process.argv[2] ?? "http://localhost:3000";
const OUT = ".screenshots/persona-switch";
const NAMES = { trisha: "Trisha", karima: "Karima", tanim: "Tanim" };
const titles = (id) => personaDemos[id].map((c) => c.title.en);

let failures = 0;
function check(ok, label) {
  console.log(`${ok ? "PASS" : "FAIL"} ${label}`);
  if (!ok) failures++;
}

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
await context.addInitScript(() => {
  if (sessionStorage.getItem("switch-seeded")) return;
  sessionStorage.setItem("switch-seeded", "1");
  localStorage.setItem("mindbridge.noticeSeen", "true");
  localStorage.setItem("mindbridge.lang", JSON.stringify("en"));
  localStorage.setItem("mindbridge.theme", JSON.stringify("light"));
});
const page = await context.newPage();

const card = (id) => page.getByRole("button", { name: new RegExp(NAMES[id]) }).first();

async function cardsState() {
  const out = {};
  for (const id of Object.keys(NAMES)) {
    const b = card(id);
    out[id] = { enabled: await b.isEnabled(), busy: await b.getAttribute("aria-busy") };
  }
  return out;
}

async function allCardsUsable(label) {
  await page.waitForTimeout(300); // let the reset effects run
  const state = await cardsState();
  const ok = Object.values(state).every((s) => s.enabled && s.busy !== "true");
  check(ok, `${label}: all three persona cards enabled ${JSON.stringify(state)}`);
  check(await page.locator("#auth-email").isEnabled(), `${label}: login form usable`);
  check(await page.getByRole("button", { name: "Log in", exact: true }).isEnabled(), `${label}: Log in button enabled`);
}

async function chatListShowsOnly(personaId, label) {
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  const nav = page.locator("aside, nav").first();
  await nav.waitFor();
  const text = await page.locator("body").innerText();
  for (const tt of titles(personaId).slice(0, 2)) check(text.includes(tt), `${label}: shows "${tt}"`);
  for (const other of Object.keys(NAMES).filter((x) => x !== personaId)) {
    for (const tt of titles(other)) {
      if (titles(personaId).includes(tt)) continue;
      check(!text.includes(tt), `${label}: does not show ${NAMES[other]}'s "${tt}"`);
    }
  }
  check(text.includes(`Demo: ${NAMES[personaId]}`), `${label}: sidebar says Demo: ${NAMES[personaId]}`);
}

// 1. /login before
const first = await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
check(/no-store/.test(first.headers()["cache-control"] ?? ""), `/login Cache-Control: ${first.headers()["cache-control"]}`);
await page.screenshot({ path: `${OUT}/login-before.png`, fullPage: true });
await allCardsUsable("fresh /login");

// 2. Trisha, then Back
await card("trisha").click();
await page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 20000 });
check(true, `Trisha opened ${new URL(page.url()).pathname}`);
await page.goBack({ waitUntil: "networkidle" });
check(new URL(page.url()).pathname === "/login", "Back returns to /login");
await allCardsUsable("after Back");
check(await page.getByRole("status").filter({ hasText: "Demo: Trisha" }).isVisible(), "banner: signed in as Demo: Trisha");
await page.screenshot({ path: `${OUT}/login-after-back.png`, fullPage: true });

// 3. Karima
await card("karima").click();
await page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 20000 });
await chatListShowsOnly("karima", "after switching to Karima");
await page.screenshot({ path: `${OUT}/chat-karima.png` });

// 4. In-app "Switch persona" (client-side navigation), then Tanim
await page.getByRole("link", { name: "Switch persona" }).click();
await page.waitForURL((u) => u.pathname === "/login", { timeout: 20000 });
await allCardsUsable("after Switch persona");
check(await page.getByRole("status").filter({ hasText: "Demo: Karima" }).isVisible(), "banner: signed in as Demo: Karima");
await page.screenshot({ path: `${OUT}/login-switch-persona.png`, fullPage: true });
await card("tanim").click();
await page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 20000 });
await page.goBack({ waitUntil: "networkidle" });
await allCardsUsable("Back after Tanim");
await page.goForward({ waitUntil: "networkidle" });
await chatListShowsOnly("tanim", "after switching to Tanim");

// Auth API answers are not cached either.
const me = await page.request.get(`${BASE}/api/auth/me`);
check(/no-store/.test(me.headers()["cache-control"] ?? ""), `/api/auth/me Cache-Control: ${me.headers()["cache-control"]}`);

await browser.close();
console.log(failures === 0 ? "ALL PASSED" : `${failures} FAILED`);
process.exit(failures === 0 ? 0 : 1);
