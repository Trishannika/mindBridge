// lib/chatKeys.js
// Browser-safe helper: which localStorage key holds the chats of the current
// session. (A demo persona's seeded conversations: lib/personaDemos.js.)
//   real account: mb_chats_user_<storageId>  (storageId = one-way hash of the user id, from /api/auth/me)
//   demo persona: mb_chats_demo_<personaId>
// Switching account switches the key, so one account never sees another
// account's chats. Logout keeps the chats; "Clear chats on this device"
// removes every key with CHATS_PREFIX. Chats are never sent to the server.

export const CHATS_PREFIX = "mb_chats_";
const SAFE_ID = /^[a-z0-9_-]{1,64}$/i;

/** @param {{ kind: "account", storageId: string } | { kind: "demo", personaId: string } | null} user */
export function chatsKeyFor(user) {
  if (user?.kind === "demo" && SAFE_ID.test(user.personaId ?? "")) return `${CHATS_PREFIX}demo_${user.personaId}`;
  if (user?.kind === "account" && SAFE_ID.test(user.storageId ?? "")) return `${CHATS_PREFIX}user_${user.storageId}`;
  return null;
}

export function isChatsKey(key) {
  return typeof key === "string" && key.startsWith(CHATS_PREFIX);
}
