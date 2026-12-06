// scripts/screenshots.mjs
// Visual self-review: saves PNGs of the main screens to .screenshots/.
// Uses playwright-core with the installed Chrome (channel "chrome"); it never
// downloads a browser. Start the app first (npm run dev or npm start), then:
//   node scripts/screenshots.mjs [baseUrl]   (default http://localhost:3000)
// The chat screenshots use a FICTIONAL sample conversation stored only in the
// headless browser's localStorage. Nothing is sent to Gemini.

import { mkdir } from "node:fs/promises";
import { chromium } from "playwright-core";

const BASE = process.argv[2] ?? "http://localhost:3000";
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
function seed({ theme, lang, withChat, chats }) {
  localStorage.setItem("mindbridge.noticeSeen", "true");
  localStorage.setItem("mindbridge.theme", JSON.stringify(theme));
  localStorage.setItem("mindbridge.lang", JSON.stringify(lang));
  localStorage.setItem("mindbridge.chats", JSON.stringify(chats));
  localStorage.setItem("mindbridge.activeChat", JSON.stringify(withChat ? "sample-1" : null));
}

const SHOTS = [
  { name: "chat-empty", path: "/", withChat: false },
  { name: "chat-messages", path: "/", withChat: true },
  { name: "demo", path: "/demo" },
  { name: "support", path: "/support" },
  { name: "privacy", path: "/privacy" },
  { name: "insights", path: "/insights" },
];

const browser = await chromium.launch({ channel: "chrome", headless: true });
await mkdir(OUT, { recursive: true });

async function shoot({ name, path, withChat = false, theme, lang = "en", viewport, click }) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, colorScheme: theme });
  const page = await context.newPage();
  await page.addInitScript(seed, {
    theme,
    lang,
    withChat,
    chats: [SAMPLE_CHAT, ...OLDER],
  });
  await page.goto(BASE + path, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  if (click) await page.getByRole("button", { name: click, exact: true }).click();
  await page.waitForTimeout(400);
  const file = `${OUT}/${name}.png`;
  await page.screenshot({ path: file });
  await context.close();
  console.log("saved", file);
}

const desktop = { width: 1440, height: 900 };
for (const theme of ["light", "dark"]) {
  for (const shot of SHOTS) await shoot({ ...shot, name: `${shot.name}-${theme}`, theme, viewport: desktop });
}
// Bangla, to compare the visual size with English.
await shoot({ name: "chat-messages-bn-light", path: "/", withChat: true, theme: "light", lang: "bn", viewport: desktop });
await shoot({ name: "chat-empty-bn-light", path: "/", theme: "light", lang: "bn", viewport: desktop });
// Settings popover open.
await shoot({ name: "settings-open-light", path: "/", withChat: true, theme: "light", viewport: desktop, click: "Settings" });
// Mobile.
const mobile = { width: 390, height: 844 };
await shoot({ name: "mobile-chat-light", path: "/", withChat: true, theme: "light", viewport: mobile });
await shoot({ name: "mobile-empty-dark", path: "/", theme: "dark", viewport: mobile });

await browser.close();
