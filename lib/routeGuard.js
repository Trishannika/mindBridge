// lib/routeGuard.js
// Pure decision used by proxy.js (route protection), so it can be tested
// with node --test without the Next.js runtime.
//   - /login, /register, /privacy, /support: open to everyone.
//   - /api/chat, /api/nudge: 401 without a session.
//   - every other page: redirect to /login (with ?next=) without a session.
//   - demo sessions cannot open /insights unless DEMO_ONLY is "true".

export const PUBLIC_PAGES = ["/login", "/register", "/privacy", "/support"];
export const PROTECTED_API = ["/api/chat", "/api/nudge"];

function isPublicPage(pathname) {
  return PUBLIC_PAGES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/**
 * @param {string} pathname
 * @param {string} search  e.g. "?days=7" or ""
 * @param {object | null} session  from lib/auth.js readSession
 * @param {{ DEMO_ONLY?: string }} env
 * @returns {{ type: "next" } | { type: "unauthorized" } | { type: "redirect", to: string }}
 */
export function guard(pathname, search, session, env = {}) {
  if (PROTECTED_API.includes(pathname)) return session ? { type: "next" } : { type: "unauthorized" };
  if (isPublicPage(pathname)) return { type: "next" };
  if (!session) {
    const next = pathname === "/" ? "" : `?next=${encodeURIComponent(`${pathname}${search ?? ""}`)}`;
    return { type: "redirect", to: `/login${next}` };
  }
  if (session.kind === "demo" && pathname.startsWith("/insights") && env.DEMO_ONLY !== "true") {
    return { type: "redirect", to: "/" };
  }
  return { type: "next" };
}
