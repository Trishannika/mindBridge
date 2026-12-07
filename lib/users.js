// lib/users.js
// SERVER ONLY. The `users` collection: { email, passwordHash, createdAt }.
// No name, no phone, no chat data, no other fields. The email has a unique
// index (lib/mongodb.js). Tests replace the store with an in-memory one
// (setUserStoreForTests), so they never need a database.

import { ObjectId } from "mongodb";
import { USERS_COLLECTION, getDb } from "./mongodb.js";

const mongoStore = {
  async findByEmail(email) {
    const db = await getDb();
    return db.collection(USERS_COLLECTION).findOne({ email }, { projection: { email: 1, passwordHash: 1 } });
  },
  /** @returns {Promise<{ ok: true, id: string } | { ok: false }>} ok false = email already used */
  async insert({ email, passwordHash }) {
    const db = await getDb();
    try {
      const res = await db.collection(USERS_COLLECTION).insertOne({ email, passwordHash, createdAt: new Date() });
      return { ok: true, id: String(res.insertedId) };
    } catch (err) {
      if (err?.code === 11000) return { ok: false };
      throw err;
    }
  },
  /**
   * Deletes ONE user record by its id (the id from the caller's own session,
   * never from the request body). @returns {Promise<boolean>} true if deleted
   */
  async deleteById(id) {
    if (typeof id !== "string" || !ObjectId.isValid(id)) return false;
    const db = await getDb();
    const res = await db.collection(USERS_COLLECTION).deleteOne({ _id: new ObjectId(id) });
    return res.deletedCount === 1;
  },
};

let store = mongoStore;

export function userStore() {
  return store;
}

/** Tests only: pass an in-memory store, or null to restore MongoDB. */
export function setUserStoreForTests(next) {
  store = next ?? mongoStore;
}

/** In-memory store with the same behaviour (unique email). For tests. */
export function memoryUserStore() {
  const rows = new Map();
  let n = 0;
  return {
    rows,
    async findByEmail(email) {
      const row = rows.get(email);
      return row ? { _id: row.id, email: row.email, passwordHash: row.passwordHash } : null;
    },
    async insert({ email, passwordHash }) {
      if (rows.has(email)) return { ok: false };
      const id = `user-${++n}`;
      rows.set(email, { id, email, passwordHash, createdAt: new Date() });
      return { ok: true, id };
    },
    async deleteById(id) {
      for (const [email, row] of rows) {
        if (row.id === id) {
          rows.delete(email);
          return true;
        }
      }
      return false;
    },
  };
}
