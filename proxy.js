// proxy.js
// Route protection (Next.js 16: the old `middleware.js` file is now `proxy.js`).
// Every page except /login, /register, /privacy and /support needs a session
// (account or demo persona); without one the visitor is sent to /login.
// /api/chat and /api/nudge answer 401 without a session (the routes check it
// again themselves, because a proxy is only a first, optimistic check).
// Demo sessions cannot open /insights unless DEMO_ONLY is on.
// The decision itself is lib/routeGuard.js (tested). Never logs tokens or emails.

import { NextResponse } from "next/server";
import { SESSION_COOKIE, readSession } from "./lib/auth.js";
import { guard } from "./lib/routeGuard.js";

export async function proxy(request) {
  const { pathname, search } = request.nextUrl;
  const session = await readSession(request.cookies.get(SESSION_COOKIE)?.value);
  const decision = guard(pathname, search, session, { DEMO_ONLY: process.env.DEMO_ONLY });
  if (decision.type === "unauthorized") return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (decision.type === "redirect") return NextResponse.redirect(new URL(decision.to, request.url));
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/api/chat",
    "/api/nudge",
    // All pages; not other API routes, Next.js assets or icons.
    "/((?!api|_next/static|_next/image|favicon.ico|icon.svg|sitemap.xml|robots.txt).*)",
  ],
};
