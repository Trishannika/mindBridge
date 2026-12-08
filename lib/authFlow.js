// lib/authFlow.js
// Browser helpers for the /login and /register pages (components/AuthPage.js).
// Pure enough to test with node --test (no DOM library needed).
//
// Why: with cacheComponents, Next.js keeps a visited route in a hidden
// <Activity> and shows it again on Back with its state intact; the browser's
// back-forward cache (bfcache) can also restore a frozen page. Either way a
// clicked persona card could come back still "loading" and block the page.
// So the transient state (loading flag, clicked persona, error, pending lock)
// is reset on mount, on "pageshow" (also event.persisted, a bfcache restore)
// and on "visibilitychange" to visible; every request ends its loading state
// in a finally block, and any loading state ends by itself after 15 s.

export const AUTH_TIMEOUT_MS = 15000;

/**
 * Calls `reset` on "pageshow" (any, including persisted bfcache restores) and
 * on "visibilitychange" when the page becomes visible.
 * @returns {() => void} removes both listeners
 */
export function bindResetEvents(win, doc, reset) {
  const onPageShow = () => reset("pageshow");
  const onVisibility = () => {
    if (doc.visibilityState === "visible") reset("visible");
  };
  win.addEventListener("pageshow", onPageShow);
  doc.addEventListener("visibilitychange", onVisibility);
  return () => {
    win.removeEventListener("pageshow", onPageShow);
    doc.removeEventListener("visibilitychange", onVisibility);
  };
}

/**
 * A one-at-a-time lock for login requests (double-click safety). A second
 * begin() while one request is pending returns false and is ignored.
 */
export function createPendingLock() {
  let pending = null;
  return {
    begin(id) {
      if (pending !== null) return false;
      pending = id;
      return true;
    },
    end() {
      pending = null;
    },
    get pending() {
      return pending;
    },
  };
}

/**
 * POSTs JSON to one of our auth routes and ALWAYS resolves:
 * { ok, error, user }. A network failure gives error "generic"; no answer
 * within `timeoutMs` aborts the request and gives error "timeout".
 */
export async function postAuth(url, body, { fetchImpl = globalThis.fetch, timeoutMs = AUTH_TIMEOUT_MS } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, error: res.ok ? null : (data?.error ?? "generic"), user: data?.user ?? null };
  } catch (err) {
    return { ok: false, error: err?.name === "AbortError" ? "timeout" : "generic", user: null };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Loading state for the auth page, independent of React (tested). `set` is
 * called with { busy, error } whenever they change.
 * - start(id): sets busy (unless a request is pending) and arms the 15 s
 *   safety timer; returns false for a second click.
 * - finish(errorCode): clears busy (always, from a finally block) and sets
 *   the error code, or null.
 * - reset(): clears busy, error and the lock (mount, pageshow, visible).
 */
export function createAuthLoading(set, { timeoutMs = AUTH_TIMEOUT_MS, setTimer = setTimeout, clearTimer = clearTimeout } = {}) {
  const lock = createPendingLock();
  let timer = null;
  const stopTimer = () => {
    if (timer !== null) clearTimer(timer);
    timer = null;
  };
  return {
    start(id) {
      if (!lock.begin(id)) return false;
      stopTimer();
      timer = setTimer(() => {
        timer = null;
        lock.end();
        set({ busy: null, error: "timeout" });
      }, timeoutMs);
      set({ busy: id, error: null });
      return true;
    },
    finish(error = null) {
      stopTimer();
      lock.end();
      set({ busy: null, error });
    },
    reset() {
      stopTimer();
      lock.end();
      set({ busy: null, error: null });
    },
    get pending() {
      return lock.pending;
    },
  };
}

/**
 * One sign-in request (form or persona card). Ignored while another one is
 * pending. On success calls onSuccess(user) and keeps the loading state (the
 * page is leaving; the 15 s timer and the pageshow reset still guard it).
 * Every other outcome ends the loading state in a finally block.
 * @returns {Promise<"ignored" | "ok" | "failed">}
 */
export async function signInFlow(loading, id, url, body, { onSuccess, fetchImpl, timeoutMs } = {}) {
  if (!loading.start(id)) return "ignored";
  let code = "generic";
  let leaving = false;
  try {
    const result = await postAuth(url, body, { fetchImpl, timeoutMs });
    if (result.ok && result.user) {
      leaving = true;
      onSuccess(result.user);
      return "ok";
    }
    code = result.error ?? "generic";
    return "failed";
  } catch {
    leaving = false;
    code = "generic";
    return "failed";
  } finally {
    if (!leaving) loading.finish(code);
  }
}

/** "Demo: Trisha" or the email, for the signed-in banner. */
export function signedInLabel(user, lang, personas, demoAs) {
  if (!user) return null;
  if (user.kind === "demo") {
    const p = personas.find((x) => x.id === user.personaId);
    return p ? demoAs(p.name[lang] ?? p.name.en) : null;
  }
  return typeof user.email === "string" && user.email !== "" ? user.email : null;
}
