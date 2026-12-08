// lib/auth.js
// SERVER ONLY (route handlers and proxy.js). Never import from a client component.
//
// Accounts store only an email and a bcrypt password hash (lib/users.js).
// Chat text and nudge events are never linked to an account.
//
// Session = a signed JWT (HS256, jose) in an httpOnly cookie:
//   account: { sub: <user id>, email, kind: "account" }  7 days
//   demo:    { demo: true, personaId, kind: "demo" }     2 hours, no database user
// The secret comes from AUTH_SECRET (at least 32 characters).
// Never log emails, passwords or tokens.

import { createHash, randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "mb_session";
export const BCRYPT_COST = 10;
export const ACCOUNT_TTL_SECONDS = 7 * 24 * 60 * 60;
export const DEMO_TTL_SECONDS = 2 * 60 * 60;
export const DEMO_PERSONA_IDS = ["trisha", "karima", "tanim"];
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 200; // bcrypt uses the first 72 bytes; this only caps the request size
const EMAIL_MAX = 254;

// ---------- passwords ----------

export async function hashPassword(password) {
  return bcrypt.hash(String(password), BCRYPT_COST);
}

export async function verifyPassword(password, passwordHash) {
  if (typeof passwordHash !== "string" || passwordHash === "") return false;
  try {
    return await bcrypt.compare(String(password), passwordHash);
  } catch {
    return false;
  }
}

// A valid hash of a random value: compared against when the email is unknown,
// so a login takes about the same time whether or not the account exists.
let dummyHash = null;
export async function dummyVerify(password) {
  dummyHash ??= await bcrypt.hash(`no-user-${Math.random()}`, BCRYPT_COST);
  await verifyPassword(password, dummyHash);
  return false;
}

// ---------- validation ----------

/** Lowercased, trimmed email, or null when the format is not valid. */
export function normalizeEmail(value) {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  if (email.length < 3 || email.length > EMAIL_MAX) return null;
  // One @, no spaces, a dot in the domain part.
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}

export function validPassword(value) {
  return typeof value === "string" && value.length >= PASSWORD_MIN && value.length <= PASSWORD_MAX;
}

// ---------- sessions ----------

function secretKey() {
  const secret = process.env.AUTH_SECRET ?? "";
  if (secret.length < 32) {
    const err = new Error("AUTH_SECRET is missing or shorter than 32 characters");
    err.name = "MissingAuthSecret";
    throw err;
  }
  return new TextEncoder().encode(secret);
}

export function authConfigured() {
  return (process.env.AUTH_SECRET ?? "").length >= 32;
}

/**
 * @param {{ userId: string, email: string } | { demo: true, personaId: string }} who
 * @returns {Promise<{ token: string, maxAge: number }>}
 */
export async function createSession(who) {
  const demo = who?.demo === true;
  if (demo && !DEMO_PERSONA_IDS.includes(who.personaId)) throw new Error("unknown persona");
  if (!demo && (typeof who?.userId !== "string" || typeof who?.email !== "string")) throw new Error("bad session");
  const maxAge = demo ? DEMO_TTL_SECONDS : ACCOUNT_TTL_SECONDS;
  const claims = demo ? { kind: "demo", demo: true, personaId: who.personaId } : { kind: "account", email: who.email };
  // A random token id (jti): every sign-in, also the same persona twice in one
  // second, gets a fresh token that replaces the previous cookie.
  let jwt = new SignJWT(claims)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setJti(randomUUID())
    .setExpirationTime(`${maxAge}s`);
  if (!demo) jwt = jwt.setSubject(who.userId);
  return { token: await jwt.sign(secretKey()), maxAge };
}

/**
 * Verifies the token. Returns the session or null (missing, expired, tampered,
 * or AUTH_SECRET not set).
 * @returns {Promise<{ kind: "account", userId: string, email: string } | { kind: "demo", personaId: string } | null>}
 */
export async function readSession(token) {
  if (typeof token !== "string" || token === "" || !authConfigured()) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    if (payload.kind === "demo" && payload.demo === true && DEMO_PERSONA_IDS.includes(payload.personaId)) {
      return { kind: "demo", personaId: payload.personaId };
    }
    if (payload.kind === "account" && typeof payload.sub === "string" && typeof payload.email === "string") {
      return { kind: "account", userId: payload.sub, email: payload.email };
    }
    return null;
  } catch {
    return null;
  }
}

// ---------- cookies ----------

export function tokenFromRequest(request) {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === SESSION_COOKIE) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}

export function sessionFromRequest(request) {
  return readSession(tokenFromRequest(request));
}

function cookieAttributes(maxAge) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

export function sessionCookie(token, maxAge) {
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; ${cookieAttributes(maxAge)}`;
}

export function clearSessionCookie() {
  return `${SESSION_COOKIE}=; ${cookieAttributes(0)}`;
}

/**
 * Per-account storage id for the browser chat key (mb_chats_user_<id>):
 * a one-way hash of the user id, so the browser never sees the raw id.
 */
// The salt keeps the old project name on purpose: changing it would change
// every account's chat key and hide their saved chats.
export function storageIdFor(userId) {
  return createHash("sha256").update(`mindbridge-chats:${userId}`).digest("hex").slice(0, 24);
}

/** What /api/auth/me returns. Never a password hash or raw user id. */
export function publicSession(session) {
  if (!session) return { user: null };
  if (session.kind === "demo") return { user: { kind: "demo", personaId: session.personaId } };
  return { user: { kind: "account", email: session.email, storageId: storageIdFor(session.userId) } };
}

/** 401 for API routes that need a session. */
export function unauthorized() {
  return Response.json({ error: "unauthorized" }, { status: 401 });
}
