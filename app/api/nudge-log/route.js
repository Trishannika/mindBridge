// app/api/nudge-log/route.js
// Anonymous nudge event log (opt-in only; the browser sends nothing unless the
// user turns on sharing in the sidebar).
//
// POST   { sessionId, triggerId, action } -> 204
//        Stores ONLY { sessionId, triggerId, action, createdAt, synthetic: false }.
//        If MongoDB is missing or down, still returns 204.
// DELETE { sessionId } -> { deleted: n }
//
// Never stores or logs the request body, IP address or user agent.
// Logs only the error name and code (e.g. "MongoServerSelectionError" / "ECONNREFUSED").

import { createHash, randomBytes } from "node:crypto";
import { getDb, COLLECTION } from "../../../lib/mongodb.js";
import { validateDelete, validateEvent } from "../../../lib/eventValidation.js";
import { clientKey, createRateLimiter } from "../../../lib/rateLimit.js";

const allow = createRateLimiter({ limit: 60, windowMs: 60 * 1000 });

// The rate limiter key is a salted hash of the IP. The salt is random per
// server process and never leaves memory, so the raw IP is not kept anywhere.
const SALT = randomBytes(16).toString("hex");
function rateKey(request) {
  return createHash("sha256").update(SALT).update(clientKey(request)).digest("hex");
}

const MAX_BODY = 512; // bytes; a valid event is far smaller

async function readJson(request) {
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY) return undefined;
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

function logError(op, err) {
  const code = typeof err?.code === "string" || typeof err?.code === "number" ? ` ${err.code}` : "";
  console.error(`[nudge-log] ${op} failed: ${err?.name ?? "Error"}${code}`);
}

export async function POST(request) {
  if (!allow(rateKey(request))) return new Response(null, { status: 429 });

  const result = validateEvent(await readJson(request));
  if (!result.ok) return Response.json({ error: "invalid_input" }, { status: 400 });

  const { sessionId, triggerId, action } = result.value;
  try {
    const db = await getDb();
    await db.collection(COLLECTION).insertOne({
      sessionId,
      triggerId,
      action,
      createdAt: new Date(),
      synthetic: false,
    });
  } catch (err) {
    logError("insert", err);
  }
  return new Response(null, { status: 204 });
}

export async function DELETE(request) {
  if (!allow(rateKey(request))) return new Response(null, { status: 429 });

  const result = validateDelete(await readJson(request));
  if (!result.ok) return Response.json({ error: "invalid_input" }, { status: 400 });

  try {
    const db = await getDb();
    const { deletedCount } = await db
      .collection(COLLECTION)
      .deleteMany({ sessionId: result.value.sessionId, synthetic: false });
    return Response.json({ deleted: deletedCount });
  } catch (err) {
    logError("delete", err);
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}
