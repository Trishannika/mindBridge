// app/api/auth/login/route.js
// POST { email, password } -> { user } and the session cookie (7 days).
// Unknown email and wrong password give the same "invalid_credentials"
// (and take about the same time). Rate limit: 10 per hour per IP.
// Never logs emails, passwords or tokens.

import {
  authConfigured,
  createSession,
  dummyVerify,
  normalizeEmail,
  publicSession,
  sessionCookie,
  verifyPassword,
} from "../../../../lib/auth.js";
import { clientKey, createRateLimiter } from "../../../../lib/rateLimit.js";
import { userStore } from "../../../../lib/users.js";

// Vercel: a cold MongoDB connection can take up to ~10 s (5 s server selection,
// plus one retry with fallback DNS in lib/mongodb.js), so allow 30 s (free plan
// limit: 60 s). Node.js runtime is the default; cacheComponents does not allow
// a `runtime` export.
export const maxDuration = 30;

const allow = createRateLimiter({ limit: 10, windowMs: 60 * 60 * 1000 });

const invalid = () => Response.json({ error: "invalid_credentials" }, { status: 401 });

export async function POST(request) {
  if (!allow(clientKey(request))) return Response.json({ error: "rate_limited" }, { status: 429 });
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }
  if (!authConfigured()) return Response.json({ error: "auth_unavailable" }, { status: 503 });
  const email = normalizeEmail(body?.email);
  const password = typeof body?.password === "string" ? body.password.slice(0, 200) : "";
  if (!email || password === "") return invalid();

  let user;
  try {
    user = await userStore().findByEmail(email);
  } catch (err) {
    console.error(`[auth] login failed: ${err?.name ?? "Error"} ${err?.code ?? ""}`.trim());
    return Response.json({ error: "auth_unavailable" }, { status: 503 });
  }
  if (!user) {
    await dummyVerify(password);
    return invalid();
  }
  if (!(await verifyPassword(password, user.passwordHash))) return invalid();

  const userId = String(user._id);
  const { token, maxAge } = await createSession({ userId, email: user.email });
  return Response.json(publicSession({ kind: "account", userId, email: user.email }), {
    headers: { "Set-Cookie": sessionCookie(token, maxAge) },
  });
}
