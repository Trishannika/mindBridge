"use client";

// components/session.js
// Browser side of signing out and deleting the account. Chats in this browser
// are never deleted here (Settings > Data does that).

import { actions } from "./appStore.js";

/** Logs out. The chats stay in this browser (under this account's key). */
export async function logOut(router) {
  try {
    await fetch("/api/auth/logout", { method: "POST" });
  } catch {
    // the cookie expires on its own
  }
  actions.setAccount(null);
  router.push("/login");
}

/**
 * Deletes the signed-in account (DELETE /api/auth/me: only the caller's own
 * record, from the session cookie) and signs out. @returns {Promise<boolean>}
 */
export async function deleteAccount(router) {
  try {
    const res = await fetch("/api/auth/me", { method: "DELETE" });
    if (!res.ok) return false;
  } catch {
    return false;
  }
  actions.setAccount(null);
  router.push("/login");
  return true;
}
