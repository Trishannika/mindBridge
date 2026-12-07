// app/api/auth/register/route.js
// POST { email, password } -> { user } and the session cookie.
// Stores ONLY { email (lowercase), passwordHash (bcryptjs, cost 10), createdAt }.
// Errors are generic: a used email gives the same "register_failed" as any
// other storage problem, so the answer does not reveal whether it exists.
// Rate limit: 10 per hour per IP (in memory). Never logs emails or passwords.

import {
  authConfigured,
  createSession,
  hashPassword,
  normalizeEmail,
  publicSession,
  sessionCookie,
  validPassword,
} from "../../../../lib/auth.js";
import { clientKey, createRateLimiter } from "../../../../lib/rateLimit.js";
import { userStore } from "../../../../lib/users.js";

const allow = createRateLimiter({ limit: 10, windowMs: 60 * 60 * 1000 });

export async function POST(request) {
  if (!allow(clientKey(request))) return Response.json({ error: "rate_limited" }, { status: 429 });
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }
  const email = normalizeEmail(body?.email);
  if (!email) return Response.json({ error: "invalid_email" }, { status: 400 });
  if (!validPassword(body?.password)) return Response.json({ error: "invalid_password" }, { status: 400 });
  if (!authConfigured()) return Response.json({ error: "auth_unavailable" }, { status: 503 });

  let created;
  try {
    created = await userStore().insert({ email, passwordHash: await hashPassword(body.password) });
  } catch (err) {
    console.error(`[auth] register failed: ${err?.name ?? "Error"} ${err?.code ?? ""}`.trim());
    created = { ok: false };
  }
  if (!created.ok) return Response.json({ error: "register_failed" }, { status: 400 });

  const { token, maxAge } = await createSession({ userId: created.id, email });
  const session = { kind: "account", userId: created.id, email };
  return Response.json(publicSession(session), { headers: { "Set-Cookie": sessionCookie(token, maxAge) } });
}
