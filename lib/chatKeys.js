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

// Persona ids before the rename (Rafi, Nusrat, Tamim -> Trisha, Karima, Tanim).
// Kept ONLY to migrate chats saved under the old demo keys once.
export const LEGACY_PERSONA_IDS = { trisha: "rafi", karima: "nusrat", tanim: "tamim" };

/**
 * One-time move of a demo persona's chats from the old key
 * (mb_chats_demo_rafi) to the new one (mb_chats_demo_trisha). The old key and
 * its seed-version key are then removed. If the new key already exists, the
 * old one is only removed. Seeded chats are re-seeded afterwards anyway
 * (DEMO_SEED_VERSION was bumped); the persona's own chats are kept.
 * @returns {boolean} true when an old key was found
 */
export function migrateLegacyDemoKey(storage, personaId) {
  const old = LEGACY_PERSONA_IDS[personaId];
  if (!old || !storage) return false;
  try {
    const oldKey = `${CHATS_PREFIX}demo_${old}`;
    const newKey = `${CHATS_PREFIX}demo_${personaId}`;
    const raw = storage.getItem(oldKey);
    if (raw === null) return false;
    if (storage.getItem(newKey) === null) storage.setItem(newKey, raw);
    storage.removeItem(oldKey);
    storage.removeItem(`${oldKey}_seedVersion`);
    return true;
  } catch {
    return false; // storage blocked: nothing to migrate
  }
}
