// app/api/auth/me/route.js
// GET -> { user: null } or
//   { user: { kind: "account", email, storageId } }  (storageId: one-way hash of the user id)
//   { user: { kind: "demo", personaId } }
// Never returns a password hash or the raw user id. No database call.
//
// DELETE -> deletes the caller's OWN account (Settings > Account > "Delete my
// account") and clears the session cookie. The user id comes only from the
// signed session cookie, never from the request, so nobody can delete another
// record. Needs an account session (401 without a session, 403 for demo
// sessions, which have no database user). Rate limit: 5 per hour per IP.
// Chats in the browser are not touched (they never were on the server).
// Logs only the error name and code, never the email or the id.

import { clearSessionCookie, publicSession, sessionFromRequest, unauthorized } from "../../../../lib/auth.js";
import { clientKey, createRateLimiter } from "../../../../lib/rateLimit.js";
import { userStore } from "../../../../lib/users.js";

// Vercel: a cold MongoDB connection can take up to ~10 s (5 s server selection,
// plus one retry with fallback DNS in lib/mongodb.js), so allow 30 s (free plan
// limit: 60 s). Node.js runtime is the default; cacheComponents does not allow
// a `runtime` export.
export const maxDuration = 30;

const allowDelete = createRateLimiter({ limit: 5, windowMs: 60 * 60 * 1000 });

export async function GET(request) {
  const session = await sessionFromRequest(request);
  return Response.json(publicSession(session), { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(request) {
  if (!allowDelete(clientKey(request))) return Response.json({ error: "rate_limited" }, { status: 429 });
  const session = await sessionFromRequest(request);
  if (!session) return unauthorized();
  if (session.kind !== "account") return Response.json({ error: "not_an_account" }, { status: 403 });
  try {
    await userStore().deleteById(session.userId);
  } catch (err) {
    console.error(`[auth] delete failed: ${err?.name ?? "Error"} ${err?.code ?? ""}`.trim());
    return Response.json({ error: "auth_unavailable" }, { status: 503 });
  }
  return Response.json(
    { ok: true },
    { headers: { "Set-Cookie": clearSessionCookie(), "Cache-Control": "no-store" } },
  );
}
