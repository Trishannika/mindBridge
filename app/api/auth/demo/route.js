// app/api/auth/demo/route.js
// POST { personaId } -> a demo session for a FICTIONAL persona (data/personas.js).
// No database user is created. Demo sessions last 2 hours.

import { DEMO_PERSONA_IDS, authConfigured, createSession, publicSession, sessionCookie } from "../../../../lib/auth.js";
import { clientKey, createRateLimiter } from "../../../../lib/rateLimit.js";

const allow = createRateLimiter({ limit: 30, windowMs: 60 * 60 * 1000 });

export async function POST(request) {
  if (!allow(clientKey(request))) return Response.json({ error: "rate_limited" }, { status: 429 });
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }
  const personaId = body?.personaId;
  if (!DEMO_PERSONA_IDS.includes(personaId)) return Response.json({ error: "invalid_input" }, { status: 400 });
  if (!authConfigured()) return Response.json({ error: "auth_unavailable" }, { status: 503 });
  const { token, maxAge } = await createSession({ demo: true, personaId });
  return Response.json(publicSession({ kind: "demo", personaId }), {
    headers: { "Set-Cookie": sessionCookie(token, maxAge) },
  });
}
