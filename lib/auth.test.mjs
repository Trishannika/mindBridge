// Run with: node --test
// Accounts and demo sessions: password hashing, register / login validation,
// generic errors, 401 without a session, demo sessions without a database
// user, per-account chat keys, and no endpoint ever returns a password hash.
// No network and no database: the user store is an in-memory fake.
import { test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

process.env.AUTH_SECRET = "test-secret-for-node-test-only-0123456789";

const auth = await import("./auth.js");
const { memoryUserStore, setUserStoreForTests } = await import("./users.js");
const { chatsKeyFor, isChatsKey } = await import("./chatKeys.js");
const { buildSeedChats } = await import("./personaDemos.js");
const { POST: registerPOST } = await import("../app/api/auth/register/route.js");
const { POST: loginPOST } = await import("../app/api/auth/login/route.js");
const { POST: logoutPOST } = await import("../app/api/auth/logout/route.js");
const { GET: meGET } = await import("../app/api/auth/me/route.js");
const { POST: demoPOST } = await import("../app/api/auth/demo/route.js");
const { POST: chatPOST } = await import("../app/api/chat/route.js");
const { POST: nudgePOST } = await import("../app/api/nudge/route.js");
const { guard, PUBLIC_PAGES } = await import("./routeGuard.js");
const { personas } = await import("../data/personas.js");

let store;
beforeEach(() => {
  store = memoryUserStore();
  setUserStoreForTests(store);
});
after(() => setUserStoreForTests(null));

let ip = 0;
function req(url, { method = "POST", body, cookie, sameIp } = {}) {
  if (!sameIp) ip++;
  const headers = { "Content-Type": "application/json", "x-forwarded-for": sameIp ?? `10.1.${Math.floor(ip / 250)}.${ip % 250}` };
  if (cookie) headers.cookie = cookie;
  return new Request(`http://localhost${url}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
}

function cookieFrom(res) {
  const set = res.headers.get("set-cookie") ?? "";
  return set.split(";")[0];
}

const register = (email, password, opts) => registerPOST(req("/api/auth/register", { body: { email, password }, ...opts }));
const login = (email, password, opts) => loginPOST(req("/api/auth/login", { body: { email, password }, ...opts }));

// ---------- passwords ----------

test("hashPassword: bcrypt cost 10, never the plain password; verifyPassword checks it", async () => {
  const hash = await auth.hashPassword("correct horse 1");
  assert.match(hash, /^\$2[aby]\$10\$/);
  assert.ok(!hash.includes("correct horse 1"));
  assert.equal(await auth.verifyPassword("correct horse 1", hash), true);
  assert.equal(await auth.verifyPassword("correct horse 2", hash), false);
  assert.equal(await auth.verifyPassword("x", ""), false);
  assert.equal(await auth.verifyPassword("x", "not-a-hash"), false);
  assert.notEqual(await auth.hashPassword("same"), await auth.hashPassword("same")); // salted
});

test("normalizeEmail and validPassword", () => {
  assert.equal(auth.normalizeEmail("  Student@Example.COM "), "student@example.com");
  for (const bad of ["", "no-at", "a@b", "a b@c.d", "@x.com", "x@.com", null, 42, `${"a".repeat(250)}@x.com`]) {
    assert.equal(auth.normalizeEmail(bad), null, String(bad));
  }
  assert.equal(auth.validPassword("1234567"), false);
  assert.equal(auth.validPassword("12345678"), true);
  assert.equal(auth.validPassword(12345678), false);
});

// ---------- register / login ----------

test("register: validates email format and password length", async () => {
  let res = await register("not-an-email", "longenough");
  assert.equal(res.status, 400);
  assert.deepEqual(await res.json(), { error: "invalid_email" });
  res = await register("a@example.com", "short");
  assert.equal(res.status, 400);
  assert.deepEqual(await res.json(), { error: "invalid_password" });
  assert.equal(store.rows.size, 0);
});

test("register: stores only email (lowercase), passwordHash and createdAt, and signs in", async () => {
  const res = await register("New.Student@Example.com", "longenough");
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.user.kind, "account");
  assert.equal(body.user.email, "new.student@example.com");
  const row = store.rows.get("new.student@example.com");
  assert.deepEqual(Object.keys(row).sort(), ["createdAt", "email", "id", "passwordHash"]); // id = Mongo _id
  assert.ok(await auth.verifyPassword("longenough", row.passwordHash));
  const cookie = res.headers.get("set-cookie");
  assert.match(cookie, /^mb_session=/);
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
  assert.match(cookie, /Max-Age=604800/); // 7 days
});

test("register: a duplicate email gives the same generic error as any storage failure", async () => {
  await register("dup@example.com", "longenough");
  const dup = await register("DUP@example.com", "another-password");
  assert.equal(dup.status, 400);
  assert.deepEqual(await dup.json(), { error: "register_failed" });
  assert.equal(dup.headers.get("set-cookie"), null);
  setUserStoreForTests({
    insert: async () => {
      throw Object.assign(new Error("db down"), { name: "MongoServerError", code: 1 });
    },
  });
  const failed = await register("other@example.com", "longenough");
  assert.equal(failed.status, dup.status);
  assert.deepEqual(await failed.json(), { error: "register_failed" });
});

test("login: unknown email and wrong password give the same generic error", async () => {
  await register("me@example.com", "longenough");
  const wrong = await login("me@example.com", "wrong-password");
  const unknown = await login("nobody@example.com", "longenough");
  assert.equal(wrong.status, 401);
  assert.equal(unknown.status, 401);
  assert.deepEqual(await wrong.json(), { error: "invalid_credentials" });
  assert.deepEqual(await unknown.json(), { error: "invalid_credentials" });
  const ok = await login("ME@example.com", "longenough");
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).user.email, "me@example.com");
});

test("register and login: 10 per hour per IP", async () => {
  const same = "10.9.9.9";
  for (let i = 0; i < 10; i++) assert.notEqual((await login("x@example.com", "longenough", { sameIp: same })).status, 429);
  assert.equal((await login("x@example.com", "longenough", { sameIp: same })).status, 429);
  const reg = "10.9.9.10";
  for (let i = 0; i < 10; i++) assert.notEqual((await register(`r${i}@example.com`, "longenough", { sameIp: reg })).status, 429);
  assert.equal((await register("r10@example.com", "longenough", { sameIp: reg })).status, 429);
});

// ---------- sessions ----------

test("unauthenticated calls to /api/chat and /api/nudge get 401 (no Gemini call)", async () => {
  const realFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    throw new Error("no network");
  };
  try {
    const chat = await chatPOST(req("/api/chat", { body: { messages: [{ role: "user", text: "Explain osmosis." }], lang: "en" } }));
    assert.equal(chat.status, 401);
    const nudge = await nudgePOST(req("/api/nudge", { body: { triggerId: "break", lang: "en" } }));
    assert.equal(nudge.status, 401);
    const forged = await chatPOST(req("/api/chat", { body: { messages: [] }, cookie: "mb_session=not.a.jwt" }));
    assert.equal(forged.status, 401);
    assert.equal(calls, 0);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("a token signed with another secret, or a tampered one, is rejected", async () => {
  const { token } = await auth.createSession({ userId: "u1", email: "a@example.com" });
  assert.equal((await auth.readSession(token)).email, "a@example.com");
  const [h, p, sig] = token.split(".");
  const payload = JSON.parse(Buffer.from(p, "base64url").toString());
  const evil = Buffer.from(JSON.stringify({ ...payload, email: "b@example.com" })).toString("base64url");
  assert.equal(await auth.readSession(`${h}.${evil}.${sig}`), null);
  const saved = process.env.AUTH_SECRET;
  process.env.AUTH_SECRET = "a-completely-different-secret-0123456789";
  assert.equal(await auth.readSession(token), null);
  process.env.AUTH_SECRET = "short";
  assert.equal(await auth.readSession(token), null); // missing / weak secret: no sessions at all
  process.env.AUTH_SECRET = saved;
});

test("demo session: no database user, persona only, 2 hours", async () => {
  const res = await demoPOST(req("/api/auth/demo", { body: { personaId: "tanim" } }));
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { user: { kind: "demo", personaId: "tanim" } });
  assert.match(res.headers.get("set-cookie"), /Max-Age=7200/);
  assert.equal(store.rows.size, 0);
  const me = await meGET(req("/api/auth/me", { method: "GET", cookie: cookieFrom(res) }));
  assert.deepEqual(await me.json(), { user: { kind: "demo", personaId: "tanim" } });
  assert.equal((await demoPOST(req("/api/auth/demo", { body: { personaId: "someone" } }))).status, 400);
  // A demo session may use the chat route (the safety rules still apply).
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new Error("no network");
  };
  try {
    const chat = await chatPOST(req("/api/chat", { body: { messages: [{ role: "user", text: "I want to die" }], lang: "en" }, cookie: cookieFrom(res) }));
    assert.equal(chat.status, 200);
    assert.equal((await chat.json()).blocked, true);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("me and logout: no session -> user null; logout clears the cookie", async () => {
  assert.deepEqual(await (await meGET(req("/api/auth/me", { method: "GET" }))).json(), { user: null });
  const out = await logoutPOST();
  assert.match(out.headers.get("set-cookie"), /^mb_session=; .*Max-Age=0/);
});

test("no endpoint returns passwordHash (or the raw user id)", async () => {
  const bodies = [];
  const reg = await register("hash@example.com", "longenough");
  bodies.push(await reg.text());
  bodies.push(await (await login("hash@example.com", "longenough")).text());
  bodies.push(await (await login("hash@example.com", "wrong-password")).text());
  bodies.push(await (await register("hash@example.com", "longenough")).text());
  bodies.push(await (await meGET(req("/api/auth/me", { method: "GET", cookie: cookieFrom(reg) }))).text());
  bodies.push(await (await demoPOST(req("/api/auth/demo", { body: { personaId: "trisha" } }))).text());
  bodies.push(await (await logoutPOST()).text());
  const { passwordHash, id } = store.rows.get("hash@example.com");
  for (const b of bodies) {
    assert.ok(!/passwordHash|password/i.test(b), b);
    assert.ok(!b.includes(passwordHash), b);
    assert.ok(!b.includes(`"${id}"`), b);
  }
  // The route sources never put the hash into a response.
  for (const f of ["register", "login", "me", "demo", "logout"]) {
    const src = readFileSync(new URL(`../app/api/auth/${f}/route.js`, import.meta.url), "utf8");
    assert.ok(!/Response\.json\([^)]*passwordHash/.test(src), f);
    assert.ok(!/console\.(log|error|warn)\([^)]*(email|password|token)\b/.test(src), `${f} must not log secrets`);
  }
});

// ---------- browser chat keys ----------

test("chat keys differ between accounts and personas; storage id is a hash, not the user id", async () => {
  const a = auth.publicSession({ kind: "account", userId: "665f00000000000000000001", email: "a@example.com" }).user;
  const b = auth.publicSession({ kind: "account", userId: "665f00000000000000000002", email: "b@example.com" }).user;
  assert.notEqual(chatsKeyFor(a), chatsKeyFor(b));
  assert.match(chatsKeyFor(a), /^mb_chats_user_[0-9a-f]{24}$/);
  assert.ok(!chatsKeyFor(a).includes("665f"));
  assert.ok(!chatsKeyFor(a).includes("example"));
  assert.equal(chatsKeyFor(a), chatsKeyFor({ ...a })); // stable for the same account
  assert.equal(chatsKeyFor({ kind: "demo", personaId: "trisha" }), "mb_chats_demo_trisha");
  assert.notEqual(chatsKeyFor({ kind: "demo", personaId: "trisha" }), chatsKeyFor({ kind: "demo", personaId: "karima" }));
  assert.equal(chatsKeyFor(null), null);
  assert.equal(chatsKeyFor({ kind: "demo", personaId: "../x" }), null);
  assert.ok(isChatsKey("mb_chats_user_abc") && !isChatsKey("mindbridge.chats"));
});

test("persona demo chats: read-only, marked Demo, one key per persona", () => {
  for (const p of personas) {
    const chats = buildSeedChats(p.id);
    assert.ok(chats.length >= 3, p.id);
    for (const chat of chats) {
      assert.equal(chat.readOnly, true);
      assert.equal(chat.demo, true);
      assert.ok(chat.id.startsWith(`seed-${p.id}-`));
    }
  }
  assert.deepEqual(buildSeedChats("nobody"), []);
});

// ---------- proxy ----------

test("route guard (proxy.js): pages need a session except /login, /register, /privacy, /support", async () => {
  const none = null;
  for (const p of PUBLIC_PAGES) assert.deepEqual(guard(p, "", none), { type: "next" }, p);
  assert.deepEqual(guard("/", "", none), { type: "redirect", to: "/login" });
  assert.deepEqual(guard("/insights", "?days=7", none), { type: "redirect", to: "/login?next=%2Finsights%3Fdays%3D7" });
  assert.deepEqual(guard("/demo", "", none), { type: "redirect", to: "/login?next=%2Fdemo" });
  assert.deepEqual(guard("/api/chat", "", none), { type: "unauthorized" });
  assert.deepEqual(guard("/api/nudge", "", none), { type: "unauthorized" });

  const account = await auth.readSession((await auth.createSession({ userId: "u9", email: "u9@example.com" })).token);
  for (const p of ["/", "/demo", "/insights", "/api/chat", "/api/nudge"]) assert.deepEqual(guard(p, "", account), { type: "next" }, p);

  const demo = await auth.readSession((await auth.createSession({ demo: true, personaId: "trisha" })).token);
  assert.deepEqual(guard("/", "", demo), { type: "next" });
  assert.deepEqual(guard("/insights", "", demo, { DEMO_ONLY: "" }), { type: "redirect", to: "/" });
  assert.deepEqual(guard("/insights", "", demo, { DEMO_ONLY: "true" }), { type: "next" });

  const src = readFileSync(new URL("../proxy.js", import.meta.url), "utf8");
  assert.match(src, /export async function proxy/);
  assert.match(src, /"\/api\/chat",\s*"\/api\/nudge"/);
});
