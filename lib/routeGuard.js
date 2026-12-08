// lib/routeGuard.js
// Pure decision used by proxy.js (route protection), so it can be tested
// with node --test without the Next.js runtime.
//   - /login, /register, /privacy, /support: open to everyone.
//   - /api/chat, /api/nudge, /api/gemini-check: 401 without a session.
//   - every other page: redirect to /login (with ?next=) without a session.

export const PUBLIC_PAGES = ["/login", "/register", "/privacy", "/support"];
export const PROTECTED_API = ["/api/chat", "/api/nudge", "/api/gemini-check"];

function isPublicPage(pathname) {
  return PUBLIC_PAGES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/**
 * @param {string} pathname
 * @param {string} search  e.g. "?next=%2F" or ""
 * @param {object | null} session  from lib/auth.js readSession
 * @returns {{ type: "next" } | { type: "unauthorized" } | { type: "redirect", to: string }}
 */
export function guard(pathname, search, session) {
  if (PROTECTED_API.includes(pathname)) return session ? { type: "next" } : { type: "unauthorized" };
  if (isPublicPage(pathname)) return { type: "next" };
  if (!session) {
    const next = pathname === "/" ? "" : `?next=${encodeURIComponent(`${pathname}${search ?? ""}`)}`;
    return { type: "redirect", to: `/login${next}` };
  }
  return { type: "next" };
}
