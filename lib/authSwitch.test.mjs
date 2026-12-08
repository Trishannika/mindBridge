// Run with: node --test   (no network, no database)
// Login page restore and persona switching (components/AuthPage.js,
// lib/authFlow.js): Back / bfcache restores never leave a card loading, a
// failed request and the 15 s timeout end the loading state, a signed-in
// visitor may use /login (banner, no redirect), signing in as another persona
// replaces the session and loads only that persona's chats, and the demo
// route is idempotent (fresh session each time).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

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
  navigator: { language: "en", languages: ["en"] },
};

const { actions, getState } = await import("../components/appStore.js");
const { chatsKeyFor } = await import("./chatKeys.js");
const { firstSeedChatId } = await import("./personaDemos.js");
const { personas } = await import("../data/personas.js");
const { UI } = await import("../components/uiText.js");
const { guard, PUBLIC_PAGES } = await import("./routeGuard.js");
const { SESSION_COOKIE, readSession } = await import("./auth.js");
const { POST: demoPOST } = await import("../app/api/auth/demo/route.js");
const {
  AUTH_TIMEOUT_MS,
  bindResetEvents,
  createAuthLoading,
  createPendingLock,
  postAuth,
  signInFlow,
  signedInLabel,
} = await import("./authFlow.js");

const src = (p) => readFileSync(new URL(p, import.meta.url), "utf8");

/** A loading controller whose state is visible to the test. */
function loadingProbe(opts) {
  const view = { busy: null, error: null };
  const loading = createAuthLoading((next) => Object.assign(view, next), opts);
  return { view, loading };
}

function pageEvents() {
  const win = new EventTarget();
  const doc = new EventTarget();
  doc.visibilityState = "visible";
  return { win, doc };
}

let ipN = 0;
async function demoLogin(personaId, cookie = null) {
  const res = await demoPOST(
    new Request("http://localhost/api/auth/demo", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": `10.55.0.${++ipN}`,
        ...(cookie ? { cookie: `${SESSION_COOKIE}=${cookie}` } : {}),
      },
      body: JSON.stringify({ personaId }),
    }),
  );
  const setCookie = res.headers.get("set-cookie") ?? "";
  const token = decodeURIComponent(/mb_session=([^;]*)/.exec(setCookie)?.[1] ?? "");
  return { res, setCookie, token, body: await res.json() };
}

// ---------- restore and loading ----------

test("pageshow with persisted true clears the loading state (Back from the app)", () => {
  const { view, loading } = loadingProbe();
  const { win, doc } = pageEvents();
  const unbind = bindResetEvents(win, doc, () => loading.reset());
  assert.equal(loading.start("trisha"), true);
  assert.equal(view.busy, "trisha");
  const ev = new Event("pageshow");
  Object.defineProperty(ev, "persisted", { value: true });
  win.dispatchEvent(ev);
  assert.equal(view.busy, null);
  assert.equal(loading.pending, null, "the lock is released: other cards work again");
  assert.equal(loading.start("karima"), true);
  unbind();
  loading.reset();
});

test("visibilitychange to visible clears loading; hidden does not", () => {
  const { view, loading } = loadingProbe();
  const { win, doc } = pageEvents();
  bindResetEvents(win, doc, () => loading.reset());
  loading.start("form");
  doc.visibilityState = "hidden";
  doc.dispatchEvent(new Event("visibilitychange"));
  assert.equal(view.busy, "form");
  doc.visibilityState = "visible";
  doc.dispatchEvent(new Event("visibilitychange"));
  assert.equal(view.busy, null);
});

test("a failed request clears loading (network error and error answer)", async () => {
  const { view, loading } = loadingProbe();
  const fail = async () => {
    throw new TypeError("failed to fetch");
  };
  assert.equal(await signInFlow(loading, "trisha", "/api/auth/demo", { personaId: "trisha" }, { fetchImpl: fail, onSuccess: () => assert.fail() }), "failed");
  assert.deepEqual(view, { busy: null, error: "generic" });

  const denied = async () => Response.json({ error: "rate_limited" }, { status: 429 });
  assert.equal(await signInFlow(loading, "karima", "/api/auth/demo", { personaId: "karima" }, { fetchImpl: denied, onSuccess: () => assert.fail() }), "failed");
  assert.deepEqual(view, { busy: null, error: "rate_limited" });
  assert.equal(loading.pending, null);
});

test("the 15 second safety timer clears loading with the friendly timeout error", () => {
  assert.equal(AUTH_TIMEOUT_MS, 15000);
  let fire = null;
  let delay = null;
  const { view, loading } = loadingProbe({ setTimer: (fn, ms) => ((fire = fn), (delay = ms), 1), clearTimer: () => {} });
  loading.start("tanim");
  assert.equal(delay, 15000);
  assert.equal(view.busy, "tanim");
  fire();
  assert.deepEqual(view, { busy: null, error: "timeout" });
  assert.equal(loading.pending, null);
  for (const lang of ["en", "bn"]) assert.ok(UI[lang].auth.errors.timeout);
  assert.equal(UI.en.auth.errors.timeout, "That took too long. Please try again.");
});

test("a request with no answer is aborted after the timeout and ends with 'timeout'", async () => {
  const hang = (_url, init) =>
    new Promise((_, reject) => init.signal.addEventListener("abort", () => reject(Object.assign(new Error("aborted"), { name: "AbortError" }))));
  const { view, loading } = loadingProbe();
  const out = await signInFlow(loading, "trisha", "/api/auth/demo", {}, { fetchImpl: hang, timeoutMs: 20, onSuccess: () => assert.fail() });
  assert.equal(out, "failed");
  assert.deepEqual(view, { busy: null, error: "timeout" });
  assert.deepEqual(await postAuth("/x", {}, { fetchImpl: hang, timeoutMs: 5 }), { ok: false, error: "timeout", user: null });
});

test("double click: a second card click while one request is pending is ignored", async () => {
  const lock = createPendingLock();
  assert.equal(lock.begin("trisha"), true);
  assert.equal(lock.begin("karima"), false);
  lock.end();
  assert.equal(lock.begin("karima"), true);

  const { loading } = loadingProbe();
  let calls = 0;
  let release;
  const slow = () => {
    calls++;
    return new Promise((r) => (release = () => r(Response.json({ user: { kind: "demo", personaId: "trisha" } }))));
  };
  let entered = 0;
  const first = signInFlow(loading, "trisha", "/api/auth/demo", {}, { fetchImpl: slow, onSuccess: () => entered++ });
  assert.equal(await signInFlow(loading, "karima", "/api/auth/demo", {}, { fetchImpl: slow, onSuccess: () => entered++ }), "ignored");
  release();
  assert.equal(await first, "ok");
  assert.equal(calls, 1);
  assert.equal(entered, 1);
  loading.reset();
});

test("the auth page resets on mount and binds pageshow / visibilitychange; success uses a full navigation", () => {
  const page = src("../components/AuthPage.js");
  assert.match(page, /bindResetEvents\(window, document, refresh\)/);
  assert.match(page, /loading\.reset\(\)/);
  assert.match(page, /window\.location\.assign\(afterLoginPath\(path\)\)/);
  assert.ok(!/router\.(push|replace)\(afterLoginPath/.test(page), "no client-side navigation after sign-in");
  // Disabled / loading come only from `busy`, which every reset clears.
  assert.match(page, /disabled=\{busy !== null\}/);
});

// ---------- signed-in visitors ----------

test("a signed-in visitor on /login is not redirected and sees the banner", () => {
  for (const session of [{ kind: "demo", personaId: "trisha" }, { kind: "account", userId: "u1", email: "a@example.com" }]) {
    assert.deepEqual(guard("/login", "", session), { type: "next" });
    assert.deepEqual(guard("/register", "", session), { type: "next" });
  }
  assert.ok(PUBLIC_PAGES.includes("/login"));
  const t = UI.en;
  const demo = signedInLabel({ kind: "demo", personaId: "trisha" }, "en", personas, t.account.demoAs);
  assert.equal(demo, "Demo: Trisha");
  assert.equal(
    t.auth.signedInBanner(demo),
    "You are signed in as Demo: Trisha. Continue to chat, or choose another account or persona below.",
  );
  assert.equal(signedInLabel({ kind: "account", email: "a@example.com" }, "en", personas, t.account.demoAs), "a@example.com");
  assert.equal(signedInLabel(null, "en", personas, t.account.demoAs), null);
  assert.equal(t.auth.continueToChat, "Continue to chat");
  assert.ok(UI.bn.auth.signedInBanner("x").includes("x"));
  // The sidebar offers "Switch persona" (to /login, no logout) for demo sessions.
  assert.ok(src("../components/Sidebar.js").includes("t.account.switchPersona"));
  for (const lang of ["en", "bn"]) assert.ok(UI[lang].account.switchPersona);
});

// ---------- session replacement ----------

test("/api/auth/demo is idempotent: the same persona twice gives two fresh, valid sessions", async () => {
  const a = await demoLogin("trisha");
  const b = await demoLogin("trisha", a.token);
  assert.equal(a.res.status, 200);
  assert.equal(b.res.status, 200);
  assert.deepEqual(a.body, b.body);
  assert.notEqual(a.token, b.token, "a fresh token every time");
  for (const x of [a, b]) {
    assert.deepEqual(await readSession(x.token), { kind: "demo", personaId: "trisha" });
    assert.match(x.setCookie, /^mb_session=[^;]+; Path=\/; HttpOnly; SameSite=Lax; Max-Age=\d+/);
  }
});

test("choosing another persona replaces the session cookie", async () => {
  const trisha = await demoLogin("trisha");
  const karima = await demoLogin("karima", trisha.token); // the old cookie is sent along
  assert.deepEqual(karima.body, { user: { kind: "demo", personaId: "karima" } });
  // Same cookie name and path: the browser overwrites the old session.
  assert.match(karima.setCookie, /^mb_session=.*; Path=\//);
  assert.deepEqual(await readSession(karima.token), { kind: "demo", personaId: "karima" });
});

test("switching persona loads only the new persona's chats (no old identity data)", () => {
  const trisha = { kind: "demo", personaId: "trisha" };
  const karima = { kind: "demo", personaId: "karima" };
  actions.setAccount(trisha, { openFirstSeed: true });
  const trishaIds = new Set(getState().chats.map((c) => c.id));
  assert.ok(trishaIds.size > 0);
  assert.equal(getState().activeChatId, firstSeedChatId("trisha"));
  // Trisha starts a chat of her own.
  actions.newChat?.();
  const own = { id: "trisha-own-1", updatedAt: Date.now(), messages: [{ id: "m1", role: "user", text: "trisha private question", at: Date.now() }] };
  actions.updateMessages?.(getState().activeChatId, () => own.messages);
  local.setItem(chatsKeyFor(trisha), JSON.stringify([...JSON.parse(local.getItem(chatsKeyFor(trisha)) ?? "[]"), own]));

  actions.setAccount(karima, { openFirstSeed: true });
  const s = getState();
  assert.deepEqual(s.account, karima);
  assert.equal(s.chatsKey, chatsKeyFor(karima));
  assert.equal(s.activeChatId, firstSeedChatId("karima"));
  assert.ok(s.chats.length > 0);
  for (const c of s.chats) {
    assert.ok(!trishaIds.has(c.id), `Trisha's chat ${c.id} under Karima`);
    assert.ok(!JSON.stringify(c).includes("trisha private question"));
  }
  // And back: Trisha's own chat is still hers.
  actions.setAccount(trisha);
  assert.ok(getState().chats.some((c) => c.id === "trisha-own-1"));
  assert.ok(!getState().chats.some((c) => c.id === firstSeedChatId("karima")));
});

test("no-store on /login, /register and the auth API (next.config.ts headers)", () => {
  const config = src("../next.config.ts");
  for (const source of ['"/login"', '"/register"', '"/api/auth/:path*"']) assert.ok(config.includes(`source: ${source}`), source);
  assert.ok(config.includes("no-store"));
});
