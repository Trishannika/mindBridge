// components/chatGroups.js
// UI helper: groups chats by last update for the sidebar
// (Today / Yesterday / Previous 7 days / Older). Pure, no storage access.

const DAY = 24 * 60 * 60 * 1000;

export const GROUP_KEYS = ["today", "yesterday", "week", "older"];

/** @returns {{ key: string, chats: object[] }[]} non-empty groups, newest first */
export function groupChats(chats, now) {
  // No clock read when there is nothing to group (server prerender has no chats).
  if (!Array.isArray(chats) || chats.length === 0) return [];
  const midnight = new Date(now ?? Date.now());
  midnight.setHours(0, 0, 0, 0);
  const today = midnight.getTime();
  const buckets = { today: [], yesterday: [], week: [], older: [] };
  for (const chat of chats) {
    const at = Number(chat.updatedAt) || 0;
    if (at >= today) buckets.today.push(chat);
    else if (at >= today - DAY) buckets.yesterday.push(chat);
    else if (at >= today - 7 * DAY) buckets.week.push(chat);
    else buckets.older.push(chat);
  }
  return GROUP_KEYS.map((key) => ({ key, chats: buckets[key] })).filter((g) => g.chats.length > 0);
}
