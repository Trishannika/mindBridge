// lib/mongodb.js
// SERVER ONLY. MongoDB Atlas connection.
// The database holds TWO collections:
//   nudge_events: { sessionId, triggerId, action, createdAt, synthetic } (anonymous)
//   users:        { email, passwordHash, createdAt } (accounts, lib/users.js)
// Chat text and nudge events are never linked to an account. Never store chat
// text, names, phone numbers, IP addresses or user agents.
//
// The client is cached on globalThis so Next.js hot reload and serverless
// warm starts reuse one connection pool instead of opening many.

import dns from "node:dns";
import { MongoClient } from "mongodb";

export const COLLECTION = "nudge_events";
export const USERS_COLLECTION = "users";
export const TTL_SECONDS = 90 * 24 * 60 * 60; // events expire after 90 days

const cache = globalThis.__mindbridgeMongo ?? (globalThis.__mindbridgeMongo = { promise: null });

// mongodb+srv:// needs a DNS SRV lookup through Node's own resolver (c-ares).
// On some Windows setups Node picks a DNS server (often 127.0.0.1) that
// refuses SRV queries: "querySrv ECONNREFUSED". Then we retry once with
// public resolvers. Only the cluster host name is looked up; no user data.
// Override with MONGODB_DNS_SERVERS="1.1.1.1,8.8.8.8".
const SRV_DNS_ERRORS = new Set(["ECONNREFUSED", "ETIMEOUT", "ESERVFAIL", "ECONNRESET"]);

function isSrvDnsError(err) {
  return err?.syscall === "querySrv" || (SRV_DNS_ERRORS.has(err?.code) && /querySrv/.test(err?.message ?? ""));
}

function fallbackDnsServers() {
  const custom = (process.env.MONGODB_DNS_SERVERS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return custom.length > 0 ? custom : ["1.1.1.1", "8.8.8.8"];
}

async function openClient(uri) {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  try {
    await client.connect();
    return client;
  } catch (err) {
    await client.close().catch(() => {});
    throw err;
  }
}

async function connect() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    const err = new Error("MONGODB_URI is not set");
    err.name = "MissingMongoUri";
    throw err;
  }
  let client;
  try {
    client = await openClient(uri);
  } catch (err) {
    if (!uri.startsWith("mongodb+srv://") || !isSrvDnsError(err)) throw err;
    dns.setServers(fallbackDnsServers()); // affects dns.resolve*, not dns.lookup
    client = await openClient(uri);
  }
  const db = client.db(process.env.MONGODB_DB || "mindbridge");
  const events = db.collection(COLLECTION);
  await Promise.all([
    events.createIndex({ createdAt: 1 }, { expireAfterSeconds: TTL_SECONDS, name: "ttl_createdAt" }),
    events.createIndex({ triggerId: 1, action: 1 }, { name: "trigger_action" }),
    events.createIndex({ sessionId: 1 }, { name: "sessionId" }),
    db.collection(USERS_COLLECTION).createIndex({ email: 1 }, { unique: true, name: "email_unique" }),
  ]);
  return { client, db };
}

/** Returns the database. Throws if MONGODB_URI is missing or the connection fails. */
export async function getDb() {
  if (!cache.promise) {
    cache.promise = connect().catch((err) => {
      cache.promise = null; // allow a retry on the next request
      throw err;
    });
  }
  return (await cache.promise).db;
}

/** Closes the cached client (used by scripts). */
export async function closeDb() {
  if (!cache.promise) return;
  try {
    const { client } = await cache.promise;
    await client.close();
  } catch {
    // ignore
  } finally {
    cache.promise = null;
  }
}
