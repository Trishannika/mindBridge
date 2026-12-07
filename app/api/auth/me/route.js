// app/api/auth/me/route.js
// GET -> { user: null } or
//   { user: { kind: "account", email, storageId } }  (storageId: one-way hash of the user id)
//   { user: { kind: "demo", personaId } }
// Never returns a password hash or the raw user id. No database call.

import { publicSession, sessionFromRequest } from "../../../../lib/auth.js";

export async function GET(request) {
  const session = await sessionFromRequest(request);
  return Response.json(publicSession(session), { headers: { "Cache-Control": "no-store" } });
}
