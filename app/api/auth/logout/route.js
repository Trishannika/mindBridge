// app/api/auth/logout/route.js
// POST -> clears the session cookie. Chats in the browser are NOT deleted.

import { clearSessionCookie } from "../../../../lib/auth.js";

export async function POST() {
  return Response.json({ ok: true }, { headers: { "Set-Cookie": clearSessionCookie() } });
}
