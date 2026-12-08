// scripts/screenshots.mjs
// Visual self-review: saves PNGs of the main screens to .screenshots/.
// Uses playwright-core with the installed Chrome (channel "chrome"); it never
// downloads a browser. Start the app first (npm run dev or npm start), then:
//   node scripts/screenshots.mjs [baseUrl] [all|themes|responsive|settings]
//   (default http://localhost:3000, all)
// "settings" opens the Settings dialog and saves every category at 1440 and
// 390 wide, light and dark, to .screenshots/settings/ (plus the phone category
// list and a confirm dialog), and prints horizontal overflow or controls cut
// off at the dialog edge.
// "redesign" saves the chat app (empty state, a conversation with a nudge, a
// Support card, a seeded demo chat; Settings closed) at 1440, 1024, 768 and
// 390 wide in dark and light to .screenshots/redesign/ (design quality loop).
// "brand" (theme, wordmark, tagline): chat empty state, a conversation,
// /login, /register, /welcome and Settings open, dark and light, at 1440,
// 1024, 768 and 390 wide (plus Bangla at 1440 and 390) to .screenshots/brand/.
// It also checks: first load is dark with a light device preference; the
// theme toggle works and persists after reload (logged out too); no flash
// (data-theme is already right when the HTML is parsed); and it prints any
// clipped wordmark or tagline.
// "responsive" saves every main page at 1440, 1024, 768 and 390 wide to
// .screenshots/responsive/ and prints horizontal overflow per shot. For
// /insights with a demo session, start the server with DEMO_ONLY=true (the
// browser build is unchanged, so the chat input stays enabled).
// The chat screenshots use a FICTIONAL sample conversation stored only in the
// headless browser's localStorage. Nothing is sent to Gemini.
// Every page needs a session: each shot first signs in as the fictional demo
// persona "trisha" (POST /api/auth/demo, no database user), so the server needs
// AUTH_SECRET. Use a test value and MONGODB_URI="" for screenshots.
// The Welcome page shots also report horizontal overflow.

import { mkdir } from "node:fs/promises";
import { chromium } from "playwright-core";

const BASE = process.argv[2] ?? "http://localhost:3000";
const MODE = process.argv[3] ?? "all";
const OUT = ".screenshots";

const now = Date.now();
const SAMPLE_CHAT = {
  id: "sample-1",
  updatedAt: now,
  messages: [
    { id: "u1", role: "user", text: "Can you explain what a binary search tree is?", at: now - 120000 },
    {
      id: "b1",
      role: "bot",
      at: now - 110000,
      text:
        "A **binary search tree** (BST) stores values so that searching is fast.\n\n" +
        "- Every node has at most two children.\n- Values in the left subtree are smaller.\n- Values in the right subtree are larger.\n\n" +
        "```js\nfunction search(node, x) {\n  if (!node || node.value === x) return node;\n  return x < node.value ? search(node.left, x) : search(node.right, x);\n}\n```\n\n" +
        "| Operation | Average | Worst |\n| --- | --- | --- |\n| Search | O(log n) | O(n) |\n| Insert | O(log n) | O(n) |",
      nudge: null,
    },
    { id: "u2", role: "user", text: "Just give me the answer for my assignment question 3.", at: now - 60000 },
    {
      id: "b2",
      role: "bot",
      at: now - 50000,
      text: "I can help you work through it. What does question 3 ask, and what have you tried so far?",
      nudge: { id: "direct_answer", choice: null, pending: false },
    },
  ],
};
const OLDER = [
  { id: "sample-2", updatedAt: now - 3600_000, messages: [{ id: "x", role: "user", text: "Summarise chapter 4 of my networking notes", at: now - 3600_000 }] },
  { id: "sample-3", updatedAt: now - 86400_000, messages: [{ id: "y", role: "user", text: "Difference between TCP and UDP", at: now - 86400_000 }] },
  { id: "sample-4", updatedAt: now - 3 * 86400_000, messages: [{ id: "z", role: "user", text: "How do I plan revision for finals?", at: now - 3 * 86400_000 }] },
];

// Runs inside the page before any app script.
function seed({ theme, lang, withChat, chats, persona }) {
  if (sessionStorage.getItem("shot-seeded")) return; // only before the first load
  sessionStorage.setItem("shot-seeded", "1");
  localStorage.setItem("mindbridge.noticeSeen", "true");
  localStorage.setItem("mindbridge.theme", JSON.stringify(theme));
  localStorage.setItem("mindbridge.lang", JSON.stringify(lang));
  // Chats of the demo session (lib/chatKeys.js); the persona's seeded demos are added on load.
  // chats === null: only the seeded demos (the first one opens).
  if (chats && persona) localStorage.setItem(`mb_chats_demo_${persona}`, JSON.stringify(chats));
  localStorage.setItem("mindbridge.activeChat", JSON.stringify(withChat ? "sample-1" : null));
}

const SHOTS = [
  { name: "chat-empty", path: "/", withChat: false, click: "New chat" },
  { name: "chat-messages", path: "/", withChat: true },
  { name: "demo", path: "/demo" },
  { name: "support", path: "/support" },
  { name: "privacy", path: "/privacy" },
  { name: "insights", path: "/insights" },
  { name: "welcome", path: "/welcome", full: true },
];

const browser = await chromium.launch({ channel: "chrome", headless: true });
await mkdir(OUT, { recursive: true });

// One demo login per persona (the demo route allows 30 per hour per IP); later shots reuse the cookie.
const cookieCache = new Map();
async function sessionCookies(persona) {
  if (!cookieCache.has(persona)) {
    const ctx = await browser.newContext();
    const login = await ctx.request.post(`${BASE}/api/auth/demo`, { data: { personaId: persona } });
    if (!login.ok()) throw new Error(`demo login failed: ${login.status()} (is AUTH_SECRET set on the server?)`);
    cookieCache.set(persona, (await ctx.storageState()).cookies);
    await ctx.close();
  }
  return cookieCache.get(persona);
}

async function shoot({ name, path, withChat = false, theme, lang = "en", viewport, click, full = false, persona = "trisha", chats = [SAMPLE_CHAT, ...OLDER], act }) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, colorScheme: theme });
  if (persona) await context.addCookies(await sessionCookies(persona));
  const page = await context.newPage();
  await page.addInitScript(seed, { theme, lang, withChat, chats, persona });
  await page.goto(BASE + path, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  if (click) {
    // First VISIBLE button with this exact text or label (the sidebar is hidden on phones).
    const buttons = page.getByRole("button", { name: click, exact: true });
    for (let i = 0; i < (await buttons.count()); i++) {
      if (await buttons.nth(i).isVisible()) {
        await buttons.nth(i).click();
        break;
      }
    }
  }
  if (act) await act(page);
  await page.waitForTimeout(400);
  if (full) {
    // Scroll through once so the scroll animations have run, then check overflow.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 400) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 60));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(600);
  }
  // Horizontal overflow of the page and of any scroll container.
  const overflow = await page.evaluate(() => {
    const out = [];
    const d = document.documentElement;
    if (d.scrollWidth > d.clientWidth) out.push(`page +${d.scrollWidth - d.clientWidth}px`);
    for (const el of document.querySelectorAll("main, main *, aside, header, [role=dialog]")) {
      const cs = getComputedStyle(el);
      if (el.scrollWidth > el.clientWidth + 1 && /(auto|scroll)/.test(cs.overflowX) && !el.closest("pre, table, .overflow-x-auto")) {
        out.push(`${el.tagName.toLowerCase()}.${String(el.className).split(" ").slice(0, 2).join(".")} +${el.scrollWidth - el.clientWidth}px`);
      }
    }
    return out;
  });
  if (overflow.length) console.log(`OVERFLOW ${name}: ${overflow.join(", ")}`);
  // Clipped wordmark or tagline (only the visible ones).
  const clipped = await page.evaluate(() =>
    [...document.querySelectorAll("[data-wordmark], [data-tagline]")]
      .filter((el) => el.offsetParent !== null && el.scrollWidth > el.clientWidth + 1)
      .map((el) => `${el.dataset.wordmark ? "wordmark" : "tagline-" + el.dataset.tagline} "${el.textContent.trim().slice(0, 24)}"`),
  );
  if (clipped.length) console.log(`CLIP ${name}: ${clipped.join(", ")}`);
  const file = `${OUT}/${name}.png`;
  await page.screenshot({ path: file, fullPage: full });
  await context.close();
  console.log("saved", file);
}

const desktop = { width: 1440, height: 900 };
const mobile = { width: 390, height: 844 };

if (MODE === "all" || MODE === "themes") {
  for (const theme of ["light", "dark"]) {
    for (const shot of SHOTS) await shoot({ ...shot, name: `${shot.name}-${theme}`, theme, viewport: desktop });
  }
  // Bangla, to compare the visual size with English.
  await shoot({ name: "chat-messages-bn-light", path: "/", withChat: true, theme: "light", lang: "bn", viewport: desktop });
  await shoot({ name: "chat-empty-bn-light", path: "/", theme: "light", lang: "bn", viewport: desktop, click: "নতুন চ্যাট" });
  // Settings dialog open.
  await shoot({ name: "settings-open-light", path: "/", withChat: true, theme: "light", viewport: desktop, click: "Settings" });
  // Mobile.
  await shoot({ name: "mobile-chat-light", path: "/", withChat: true, theme: "light", viewport: mobile });
  await shoot({ name: "mobile-empty-dark", path: "/", theme: "dark", viewport: mobile, click: "New chat" });
  // Welcome / About page: BN at both widths, EN mobile.
  await shoot({ name: "welcome-bn-light", path: "/welcome", theme: "light", lang: "bn", viewport: desktop, full: true });
  await shoot({ name: "mobile-welcome-light", path: "/welcome", theme: "light", viewport: mobile, full: true });
  await shoot({ name: "mobile-welcome-bn-dark", path: "/welcome", theme: "dark", lang: "bn", viewport: mobile, full: true });
}

if (MODE === "all" || MODE === "responsive") {
  await mkdir(`${OUT}/responsive`, { recursive: true });
  const PAGES = [
    { name: "login", path: "/login", persona: null },
    { name: "register", path: "/register", persona: null },
    { name: "welcome", path: "/welcome" },
    { name: "chat-empty", path: "/", chats: [], click: "New chat" },
    { name: "chat-messages", path: "/", withChat: true },
    { name: "seed-trisha", path: "/", persona: "trisha", chats: null },
    { name: "seed-karima", path: "/", persona: "karima", chats: null },
    { name: "seed-tanim", path: "/", persona: "tanim", chats: null },
    { name: "support", path: "/support" },
    { name: "privacy", path: "/privacy" },
  ];
  // /insights is open to demo sessions only with DEMO_ONLY=true on the server.
  if (process.env.SHOT_INSIGHTS === "1") PAGES.splice(0, PAGES.length, { name: "insights", path: "/insights" });
  for (const width of [1440, 1024, 768, 390]) {
    const viewport = { width, height: width === 390 ? 844 : width === 768 ? 1024 : 900 };
    for (const p of PAGES) await shoot({ ...p, name: `responsive/${p.name}-${width}`, theme: "light", viewport });
  }
}

if (MODE === "all" || MODE === "settings") {
  await mkdir(`${OUT}/settings`, { recursive: true });
  const CATS = ["General", "Learning", "Nudges", "Privacy", "Data", "Account", "About"];
  // Opens Settings (through the drawer on phones), then a category tab.
  const openSettings = (category, extra) => async (page) => {
    const phone = page.viewportSize().width < 640;
    if (phone) await page.getByRole("button", { name: "Toggle sidebar" }).first().click();
    await page.waitForTimeout(250);
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await page.waitForTimeout(250);
    if (category) await page.getByRole("tab", { name: category, exact: true }).click();
    if (extra) await extra(page);
    await page.waitForTimeout(250);
    // Controls cut off at the dialog edge, and sideways scrolling inside it.
    const issues = await page.evaluate(() => {
      const dlg = document.querySelector('[role=dialog][aria-modal=true]');
      if (!dlg) return ["no dialog"];
      const box = dlg.getBoundingClientRect();
      const out = [];
      for (const el of dlg.querySelectorAll("button, select, a, [role=switch]")) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (r.left < box.left - 0.5 || r.right > box.right + 0.5) out.push(`cut: ${el.textContent.trim().slice(0, 30) || el.getAttribute("aria-label")}`);
      }
      for (const el of dlg.querySelectorAll("*")) {
        if (el.scrollWidth > el.clientWidth + 1 && /(auto|scroll)/.test(getComputedStyle(el).overflowX)) out.push(`x-scroll: ${el.className}`.slice(0, 80));
      }
      return out;
    });
    if (issues.length) console.log(`SETTINGS ISSUE: ${issues.join(" | ")}`);
  };
  for (const theme of ["light", "dark"]) {
    for (const width of [1440, 390]) {
      const viewport = { width, height: width === 390 ? 844 : 900 };
      for (const cat of CATS) {
        await shoot({ name: `settings/${cat.toLowerCase()}-${width}-${theme}`, path: "/", withChat: true, theme, viewport, act: openSettings(cat) });
      }
      if (width === 390) await shoot({ name: `settings/list-390-${theme}`, path: "/", withChat: true, theme, viewport, act: openSettings(null) });
    }
  }
  await shoot({ name: "settings/general-1440-bn-light", path: "/", withChat: true, theme: "light", lang: "bn", viewport: desktop, act: async (page) => {
    await page.getByRole("button", { name: "সেটিংস", exact: true }).click();
  } });
  await shoot({ name: "settings/confirm-1440-light", path: "/", withChat: true, theme: "light", viewport: desktop, act: openSettings("Data", async (page) => {
    await page.getByRole("button", { name: /^Clear.*Clear chats on this device$/ }).click();
  }) });
}

if (MODE === "redesign") {
  await mkdir(`${OUT}/redesign`, { recursive: true });
  // FICTIONAL conversation with the Support card (helplines listed inline).
  const SUPPORT_CHAT = {
    id: "sample-1",
    updatedAt: now,
    messages: [
      { id: "s-u1", role: "user", text: "This week has been a lot. I do not know who to talk to.", at: now - 60000 },
      {
        id: "s-b1",
        role: "bot",
        at: now - 50000,
        text:
          [
            "**Thank you for telling me. That sounds like a lot to carry.**",
            "I am an AI study helper, so I cannot give advice about this. People can listen in a way I cannot.",
            ["- talk to someone you trust", "- see the helplines below"].join(String.fromCharCode(10)),
            "We can also continue with your studies whenever you wish.",
          ].join(String.fromCharCode(10, 10)),
        replyActions: ["study_plan"],
        replyLang: "en",
        nudge: { id: "support", choice: null, pending: false, lang: "en", lines: true },
      },
    ],
  };
  // Scrolls the message list to the end so the nudge / Support card is in view.
  const toEnd = async (page) => {
    await page.evaluate(() => {
      const list = document.querySelector("main .overflow-y-auto");
      if (list) list.scrollTop = list.scrollHeight;
    });
    await page.waitForTimeout(400);
  };
  const STATES = [
    { name: "empty", chats: [], click: "New chat" },
    { name: "nudge", withChat: true, act: toEnd },
    { name: "support", withChat: true, chats: [SUPPORT_CHAT, ...OLDER], act: toEnd },
    { name: "demo", chats: null },
  ];
  for (const theme of ["dark", "light"]) {
    for (const width of [1440, 1024, 768, 390]) {
      const viewport = { width, height: width === 390 ? 844 : width === 768 ? 1024 : 900 };
      for (const st of STATES) await shoot({ path: "/", ...st, name: `redesign/${st.name}-${width}-${theme}`, theme, viewport });
    }
  }
}

if (MODE === "brand") {
  await mkdir(`${OUT}/brand`, { recursive: true });
  const openSettings = async (page) => {
    if (page.viewportSize().width < 1024) await page.getByRole("button", { name: /Toggle sidebar|সাইডবার/ }).first().click();
    await page.waitForTimeout(300);
    await page.getByRole("button", { name: /^(Settings|সেটিংস)$/ }).first().click();
    await page.waitForTimeout(400);
  };
  const STATES = [
    { name: "empty", path: "/", chats: [], click: "New chat" },
    { name: "conversation", path: "/", withChat: true },
    { name: "login", path: "/login", persona: null },
    { name: "register", path: "/register", persona: null },
    { name: "welcome", path: "/welcome" },
    { name: "settings", path: "/", withChat: true, act: openSettings },
  ];
  const heightFor = (w) => (w === 390 ? 844 : w === 768 ? 1024 : 900);
  for (const theme of ["dark", "light"]) {
    for (const width of [1440, 1024, 768, 390]) {
      const viewport = { width, height: heightFor(width) };
      for (const st of STATES) await shoot({ ...st, name: `brand/${st.name}-${width}-${theme}`, theme, viewport });
    }
  }
  // Bangla UI: overlap / clipping check.
  for (const width of [1440, 390]) {
    for (const st of STATES) {
      const click = st.click === "New chat" ? "নতুন চ্যাট" : st.click;
      await shoot({ ...st, click, name: `brand/bn-${st.name}-${width}-dark`, theme: "dark", lang: "bn", viewport: { width, height: heightFor(width) } });
    }
  }
  // Keyboard focus ring on the theme toggle, both themes.
  for (const theme of ["dark", "light"]) {
    await shoot({ name: `brand/focus-login-1440-${theme}`, path: "/login", persona: null, theme, viewport: desktop, act: async (page) => {
      await page.getByRole("button", { name: /Switch to (light|dark) theme/ }).focus();
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Tab");
    } });
  }

  // ---- Behaviour checks (no seeded storage, device prefers LIGHT). ----
  const results = [];
  const check = (label, ok, detail = "") => results.push(`${ok ? "PASS" : "FAIL"} ${label}${detail ? ` (${detail})` : ""}`);
  const ctx = await browser.newContext({ viewport: desktop, colorScheme: "light" });
  const page = await ctx.newPage();
  // Record data-theme as soon as the document is parsed (before hydration).
  await page.addInitScript(() => {
    document.addEventListener("readystatechange", () => {
      if (document.readyState === "interactive") window.__parsedTheme = document.documentElement.getAttribute("data-theme");
    });
  });
  for (const path of ["/login", "/register"]) {
    await page.goto(BASE + path, { waitUntil: "networkidle" });
    const t = await page.evaluate(() => [window.__parsedTheme, document.documentElement.getAttribute("data-theme")]);
    check(`first load of ${path} is dark with a light device preference`, t[0] === "dark" && t[1] === "dark", t.join(" -> "));
  }
  const html = await (await ctx.request.get(BASE + "/login")).text();
  check("server HTML starts dark and runs the boot script in <head>", /<html[^>]*data-theme="dark"/.test(html) && /<head>.*setAttribute\(.data-theme/s.test(html));
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await page.waitForTimeout(300);
  check("toggle switches to light at once", (await page.evaluate(() => document.documentElement.getAttribute("data-theme"))) === "light");
  check("choice stored under mindbridge.theme", (await page.evaluate(() => localStorage.getItem("mindbridge.theme"))) === '"light"');
  await page.reload({ waitUntil: "networkidle" });
  const after = await page.evaluate(() => [window.__parsedTheme, document.documentElement.getAttribute("data-theme")]);
  check("light persists after reload, logged out, without a flash", after[0] === "light" && after[1] === "light", after.join(" -> "));
  check("toggle now offers dark", (await page.getByRole("button", { name: "Switch to dark theme" }).count()) === 1);
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await page.waitForTimeout(300);
  check("toggle back to dark", (await page.evaluate(() => document.documentElement.getAttribute("data-theme"))) === "dark");
  // Signed in: the chat top bar has the toggle too.
  await ctx.addCookies(await sessionCookies("trisha"));
  await page.evaluate(() => localStorage.setItem("mindbridge.noticeSeen", "true"));
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  check("chat top bar has the theme toggle", (await page.getByRole("button", { name: /Switch to (light|dark) theme/ }).count()) >= 1);
  check("tab title", (await page.title()) === "MindVero · Stay true to your mind", await page.title());
  await ctx.close();
  console.log(results.join(String.fromCharCode(10)));
}

await browser.close();
