// Run with: node --test
// Settings dialog (components/SettingsDialog.js, lib/settingsModel.js):
// every earlier setting key still exists and still takes effect, statistics
// are off by default, Support for serious topics cannot be turned off,
// "Delete my account" deletes only the caller's own record and needs a
// session, the chat export makes no server call, and demo sessions never see
// "Delete my account". No network and no database.
import { test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

process.env.AUTH_SECRET = "test-secret-for-node-test-only-0123456789";

// ---- a tiny browser for components/appStore.js ----
function memoryStorage() {
  const m = new Map();
  return {
    get length() {
      return m.size;
    },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    clear: () => m.clear(),
  };
}
const local = memoryStorage();
globalThis.window = {
  localStorage: local,
  sessionStorage: memoryStorage(),
  matchMedia: () => ({ matches: false }),
  location: { search: "" },
  navigator: { language: "bn-BD", languages: ["bn-BD", "en"] },
};

const { actions, getState, UI_KEYS } = await import("../components/appStore.js");
const { KEYS } = await import("./localStore.js");
const { TELEMETRY_KEYS } = await import("./telemetry.js");
const model = await import("./settingsModel.js");
const prefs = await import("./nudgePrefs.js");
const { buildChatsExport, chatsExportFileName } = await import("./exportChats.js");
const { UI } = await import("../components/uiText.js");
const { memoryUserStore, setUserStoreForTests } = await import("./users.js");
const { POST: registerPOST } = await import("../app/api/auth/register/route.js");
const { POST: demoPOST } = await import("../app/api/auth/demo/route.js");
const { GET: meGET, DELETE: meDELETE } = await import("../app/api/auth/me/route.js");

const src = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const stored = (key) => JSON.parse(local.getItem(key));

// The setting keys that existed before the redesign. They must not change.
const EARLIER_KEYS = {
  lang: "mindbridge.lang",
  theme: "mindbridge.theme",
  textSize: "mindbridge.textSize",
  responseStyle: "mindbridge.responseStyle",
  learningSupport: "mindbridge.learningSupport",
  telemetryOptIn: "mindbridge.telemetryOptIn",
};

test("every earlier setting key still exists with the same name", () => {
  assert.equal(KEYS.lang, EARLIER_KEYS.lang);
  assert.equal(UI_KEYS.theme, EARLIER_KEYS.theme);
  assert.equal(UI_KEYS.textSize, EARLIER_KEYS.textSize);
  assert.equal(UI_KEYS.responseStyle, EARLIER_KEYS.responseStyle);
  assert.equal(UI_KEYS.learningSupport, EARLIER_KEYS.learningSupport);
  assert.equal(TELEMETRY_KEYS.optIn, EARLIER_KEYS.telemetryOptIn);
  const modelKeys = new Set(Object.values(model.SETTINGS_ROWS).flat().map((r) => r.key).filter(Boolean));
  for (const key of Object.values(EARLIER_KEYS)) assert.ok(modelKeys.has(key), `${key} has a row`);
});

test("every earlier setting is still in the dialog (none dropped), with BN and EN text", () => {
  const ids = Object.values(model.SETTINGS_ROWS).flat().map((r) => r.id);
  for (const id of [
    "theme",
    "language",
    "responseLength",
    "responseTone",
    "textSize",
    "learningSupport",
    "shareStats",
    "deleteStats",
    "exportMarkdown",
    "clearMine",
    "clearDevice",
    "resetDemo",
    "logout",
  ]) {
    assert.ok(ids.includes(id), id);
  }
  assert.deepEqual(model.SETTINGS_CATEGORIES, ["general", "learning", "nudges", "privacy", "data", "account", "about"]);
  const dialog = src("../components/SettingsDialog.js");
  for (const lang of ["en", "bn"]) {
    const d = UI[lang].settingsDialog;
    for (const c of model.SETTINGS_CATEGORIES) assert.ok(d.categories[c], `${lang} category ${c}`);
    for (const id of ids) {
      assert.ok(Array.isArray(d.rows[id]) && d.rows[id][0], `${lang} row ${id}`);
      assert.ok(dialog.includes(`case "${id}"`), `dialog renders ${id}`);
    }
    assert.ok(UI[lang].toast.saved, `${lang} Saved toast`);
  }
});

test("every earlier setting still takes effect and is saved under its key", () => {
  actions.setThemePref("dark");
  assert.equal(stored(EARLIER_KEYS.theme), "dark");
  assert.equal(getState().theme, "dark");
  actions.setThemePref("system");
  assert.equal(stored(EARLIER_KEYS.theme), "system"); // "system" is stored; nothing stored = dark

  actions.setLangPref("bn");
  assert.equal(stored(EARLIER_KEYS.lang), "bn");
  actions.setLangPref("en");
  assert.equal(stored(EARLIER_KEYS.lang), "en");
  assert.equal(getState().langPref, "manual");
  // Auto-detect: the browser prefers Bangla here; the resolved value still goes to the old key.
  actions.setLangPref("auto");
  assert.equal(getState().lang, "bn");
  assert.equal(stored(EARLIER_KEYS.lang), "bn");
  assert.equal(stored(UI_KEYS.langPref), "auto");
  actions.setLang("en"); // a chosen language (login page) turns auto off
  assert.equal(getState().langPref, "manual");

  actions.setTextSize("large");
  assert.equal(stored(EARLIER_KEYS.textSize), "large");
  actions.setResponseStyle({ length: "detailed" });
  actions.setResponseStyle({ tone: "formal" });
  assert.deepEqual(stored(EARLIER_KEYS.responseStyle), { length: "detailed", tone: "formal" });
  actions.setLearningSupport(false);
  assert.equal(stored(EARLIER_KEYS.learningSupport), false);
  actions.setLearningSupport(true);
  assert.equal(stored(EARLIER_KEYS.learningSupport), true);

  actions.setShareStats(true);
  assert.equal(getState().shareStats, true);
  assert.equal(local.getItem(EARLIER_KEYS.telemetryOptIn) !== null, true);
  actions.setShareStats(false);
  assert.equal(getState().shareStats, false);

  actions.setNudgePref("breakReminders", false);
  assert.deepEqual(stored(prefs.NUDGE_PREFS_KEY), { breakReminders: false, tryItFirst: true, privacyWarnings: true });
  actions.setNudgePref("breakReminders", true);
});

test("anonymous nudge statistics default to OFF", async () => {
  const row = model.SETTINGS_ROWS.privacy.find((r) => r.id === "shareStats");
  assert.equal(row.default, false);
  const fresh = memoryStorage();
  const saved = globalThis.window.localStorage;
  globalThis.window.localStorage = fresh;
  try {
    const { isOptedIn } = await import("./telemetry.js");
    assert.equal(isOptedIn(), false);
  } finally {
    globalThis.window.localStorage = saved;
  }
  // "Delete my anonymous statistics" only appears while sharing is on.
  assert.ok(!model.visibleRows("data", { kind: "account", optedIn: false }).some((r) => r.id === "deleteStats"));
  assert.ok(model.visibleRows("data", { kind: "account", optedIn: true }).some((r) => r.id === "deleteStats"));
});

test("Support for serious topics cannot be turned off", () => {
  const allOff = { breakReminders: false, tryItFirst: false, privacyWarnings: false };
  assert.equal(prefs.nudgeAllowed("support", allOff), true);
  assert.equal(prefs.nudgeAllowed("help_request", allOff), true);
  // A card that comes with a safety category (the self-harm crisis card) is always kept.
  assert.deepEqual(prefs.visibleNudge({ id: "support" }, allOff, { safety: { category: "selfHarm" } }), { id: "support" });
  assert.deepEqual(prefs.visibleNudge({ id: "personal_info" }, allOff, { safety: { category: "x" } }), { id: "personal_info" });
  // No preference group can name the support triggers.
  for (const ids of Object.values(prefs.NUDGE_PREF_GROUPS)) {
    for (const id of prefs.ALWAYS_SHOWN) assert.ok(!ids.includes(id), id);
  }
  // Stored junk cannot add a switch for support either.
  assert.deepEqual(Object.keys(prefs.normalizeNudgePrefs({ support: false })), ["breakReminders", "tryItFirst", "privacyWarnings"]);
  assert.equal(prefs.nudgeAllowed("support", { support: false }), true);
  const row = model.SETTINGS_ROWS.nudges.find((r) => r.id === "supportAlways");
  assert.equal(row.control, "readonly");
  assert.equal(row.key, undefined);
  // The other switches work and only hide their own cards.
  assert.equal(prefs.nudgeAllowed("break", allOff), false);
  assert.equal(prefs.nudgeAllowed("direct_answer", allOff), false);
  assert.equal(prefs.nudgeAllowed("direct_answer_repeat", allOff), false);
  assert.equal(prefs.nudgeAllowed("personal_info", allOff), false);
  assert.equal(prefs.nudgeAllowed("check_in", allOff), true);
  assert.equal(prefs.nudgeAllowed("break", {}), true); // default on
  // ChatView applies it after the rules, never inside them.
  const chat = src("../components/ChatView.js");
  assert.match(chat, /visibleNudge\(plannedNudge, st\.nudgePrefs, \{ safety \}\)/);
  for (const f of ["./rules.js", "./triggers.js", "./chatTurn.js", "./safetyCategories.js"]) {
    assert.ok(!src(f).includes("nudgePrefs"), `${f} does not read the nudge settings`);
  }
});

// ---- Delete my account ----
let store;
beforeEach(() => {
  store = memoryUserStore();
  setUserStoreForTests(store);
});
after(() => setUserStoreForTests(null));

let ip = 0;
function req(url, { method = "POST", body, cookie } = {}) {
  ip++;
  const headers = { "Content-Type": "application/json", "x-forwarded-for": `10.9.${Math.floor(ip / 250)}.${ip % 250}` };
  if (cookie) headers.cookie = cookie;
  return new Request(`http://localhost${url}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
}
const cookieFrom = (res) => (res.headers.get("set-cookie") ?? "").split(";")[0];

test("Delete my account: needs a session, deletes only the caller's own record, signs out", async () => {
  const a = await registerPOST(req("/api/auth/register", { body: { email: "a@example.com", password: "longenough" } }));
  const b = await registerPOST(req("/api/auth/register", { body: { email: "b@example.com", password: "longenough" } }));
  assert.equal(store.rows.size, 2);

  // No session: 401, nothing deleted.
  assert.equal((await meDELETE(req("/api/auth/me", { method: "DELETE" }))).status, 401);
  assert.equal(store.rows.size, 2);

  // A body naming another user is ignored: the id comes from the session only.
  const bId = store.rows.get("b@example.com").id;
  const res = await meDELETE(
    req("/api/auth/me", { method: "DELETE", cookie: cookieFrom(a), body: { userId: bId, email: "b@example.com" } }),
  );
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
  assert.match(res.headers.get("set-cookie"), /^mb_session=; .*Max-Age=0/);
  assert.equal(store.rows.has("a@example.com"), false);
  assert.equal(store.rows.has("b@example.com"), true);
  assert.ok(cookieFrom(b));

  // The route never reads an id or email from the request body.
  const route = src("../app/api/auth/me/route.js");
  assert.match(route, /deleteById\(session\.userId\)/);
  assert.ok(!/request\.json\(\)/.test(route));
  assert.ok(!/console\.(log|error|warn)\([^)]*(email|userId|password|token)\b/.test(route));
});

test("Delete my account: demo sessions have no database user and get 403", async () => {
  const demo = await demoPOST(req("/api/auth/demo", { body: { personaId: "karima" } }));
  await registerPOST(req("/api/auth/register", { body: { email: "c@example.com", password: "longenough" } }));
  const res = await meDELETE(req("/api/auth/me", { method: "DELETE", cookie: cookieFrom(demo) }));
  assert.equal(res.status, 403);
  assert.equal(store.rows.size, 1);
  // GET still answers as before.
  assert.deepEqual(await (await meGET(req("/api/auth/me", { method: "GET", cookie: cookieFrom(demo) }))).json(), {
    user: { kind: "demo", personaId: "karima" },
  });
});

test("Delete my account: rate limited (5 per hour per IP)", async () => {
  const codes = [];
  for (let i = 0; i < 7; i++) {
    const r = new Request("http://localhost/api/auth/me", { method: "DELETE", headers: { "x-forwarded-for": "10.200.0.1" } });
    codes.push((await meDELETE(r)).status);
  }
  assert.deepEqual(codes, [401, 401, 401, 401, 401, 429, 429]);
});

test("demo sessions do not see Delete my account; real accounts do", () => {
  const ids = (who) => model.visibleRows("account", who).map((r) => r.id);
  assert.deepEqual(ids({ kind: "demo" }), ["who", "logout"]);
  assert.deepEqual(ids({ kind: "account" }), ["who", "logout", "deleteAccount"]);
  assert.ok(!ids({ kind: null }).includes("deleteAccount"));
  // Reset demo chats: demo sessions only.
  assert.ok(model.visibleRows("data", { kind: "demo" }).some((r) => r.id === "resetDemo"));
  assert.ok(!model.visibleRows("data", { kind: "account" }).some((r) => r.id === "resetDemo"));
});

test("Export chats: built in the browser, no server call, no temporary chats, masked text", () => {
  const chats = [
    {
      id: "c1",
      updatedAt: 1_700_000_000_000,
      messages: [
        { id: "1", role: "user", text: "My number is 01712345678", at: 1_700_000_000_000 },
        { id: "2", role: "bot", text: "Hello", at: 1_700_000_001_000, nudge: { id: "personal_info" } },
      ],
    },
    { id: "tmp", temporary: true, messages: [{ id: "3", role: "user", text: "secret" }] },
  ];
  const doc = buildChatsExport(chats, { now: 0, mask: (t) => t.replace(/\d{6,}/g, "[phone]"), title: () => "T" });
  assert.equal(doc.format, "mindvero-chats");
  assert.equal(doc.chats.length, 1);
  assert.deepEqual(doc.chats[0].messages.map((m) => [m.role, m.text]), [
    ["user", "My number is [phone]"],
    ["assistant", "Hello"],
  ]);
  assert.ok(!JSON.stringify(doc).includes("secret"));
  assert.match(chatsExportFileName(0), /^mindvero-chats-1970-01-01\.json$/);

  assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon/.test(src("./exportChats.js")));
  const dialog = src("../components/SettingsDialog.js");
  const body = dialog.slice(dialog.indexOf("function exportJson()"), dialog.indexOf("async function deleteStats()"));
  assert.ok(body.includes("buildChatsExport") && body.includes("createObjectURL"));
  assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon/.test(body), "export makes no network call");
});

test("the old Settings popover is gone; the dialog is accessible", () => {
  assert.equal(existsSync(new URL("../components/SettingsPopover.js", import.meta.url)), false);
  const sidebar = src("../components/Sidebar.js");
  assert.ok(!sidebar.includes("SettingsPopover"));
  assert.match(sidebar, /<SettingsDialog/);
  assert.match(sidebar, /returnFocusRef=\{settingsButtonRef\}/);
  const dialog = src("../components/SettingsDialog.js");
  for (const re of [
    /role="dialog"/,
    /aria-modal="true"/,
    /role="tablist"/,
    /aria-orientation="vertical"/,
    /role="tab"/,
    /role="tabpanel"/,
    /e\.key === "Escape"/,
    /e\.key === "Tab"/,
    /sm:max-w-\[760px\]/,
    /sm:max-h-\[80vh\]/,
    /sm:w-\[200px\]/,
    /overflow-x-hidden/,
    /toast\("saved"\)/,
  ]) {
    assert.match(dialog, re);
  }
  assert.ok(!/>\s*Save\s*</.test(dialog), "no Save button");
  const sw = src("../components/Switch.js");
  assert.match(sw, /role="switch"/);
  assert.match(sw, /aria-checked=\{checked\}/);
  assert.match(sw, /focus-visible:ring-2/);
  assert.deepEqual(
    ["ArrowDown", "ArrowUp", "Home", "End"].map((k) => model.moveCategory("general", k)),
    ["learning", "about", "general", "about"],
  );
});

test("version label matches package.json", () => {
  assert.equal(model.APP_VERSION, JSON.parse(src("../package.json")).version);
});
