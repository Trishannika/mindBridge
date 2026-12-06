// lib/chatTools.js
// Pure helpers for chat features (no DOM, no network): Markdown export,
// chat search, pinned ordering and the time-of-day greeting.

/** Local hour -> "morning" | "afternoon" | "evening" | "night". */
export function timeOfDay(hour) {
  const h = ((Math.floor(Number(hour)) % 24) + 24) % 24;
  if (h >= 5 && h < 12) return "morning";
  if (h >= 12 && h < 17) return "afternoon";
  if (h >= 17 && h < 21) return "evening";
  return "night";
}

const GREETINGS = {
  en: { morning: "Good morning", afternoon: "Good afternoon", evening: "Good evening", night: "Good night" },
  bn: { morning: "শুভ সকাল", afternoon: "শুভ অপরাহ্ন", evening: "শুভ সন্ধ্যা", night: "শুভ রাত্রি" },
};

/** Greeting for the local hour in Bangla or English. */
export function timeGreeting(hour, lang = "en") {
  return (GREETINGS[lang] ?? GREETINGS.en)[timeOfDay(hour)];
}

/**
 * Splits chats for the sidebar: pinned chats first (in pin order, newest pin
 * first), then all others in their existing order. Unknown pin ids are ignored.
 * @param {{ id: string }[]} chats
 * @param {string[]} pinnedIds newest pin first
 */
export function splitPinned(chats, pinnedIds = []) {
  const byId = new Map(chats.map((c) => [c.id, c]));
  const pinned = [];
  const seen = new Set();
  for (const id of pinnedIds) {
    if (byId.has(id) && !seen.has(id)) {
      pinned.push(byId.get(id));
      seen.add(id);
    }
  }
  return { pinned, others: chats.filter((c) => !seen.has(c.id)) };
}

/** Toggles a pin: pinning puts the id first, unpinning removes it. */
export function togglePin(pinnedIds = [], id) {
  return pinnedIds.includes(id) ? pinnedIds.filter((p) => p !== id) : [id, ...pinnedIds];
}

function snippetAround(text, index, length, radius = 40) {
  const start = Math.max(0, index - radius);
  const end = Math.min(text.length, index + length + radius);
  return `${start > 0 ? "…" : ""}${text.slice(start, end).replace(/\s+/g, " ").trim()}${end < text.length ? "…" : ""}`;
}

/**
 * Local search over chat titles and message text (case-insensitive).
 * Title matches come first, then message matches; each chat appears once.
 * @param {{ id: string, messages: { text: string }[] }[]} chats
 * @param {string} query
 * @param {(chat) => string} getTitle
 * @param {(text: string) => string} [mask] applied to message text before matching (e.g. sanitize)
 * @returns {{ chat, title: string, snippet: string | null }[]}
 */
export function searchChats(chats, query, getTitle, mask = (s) => s) {
  const q = String(query ?? "").trim().toLowerCase();
  if (!q) return chats.map((chat) => ({ chat, title: getTitle(chat), snippet: null }));
  const byTitle = [];
  const byText = [];
  for (const chat of chats) {
    const title = getTitle(chat);
    if (title.toLowerCase().includes(q)) {
      byTitle.push({ chat, title, snippet: null });
      continue;
    }
    for (const m of chat.messages ?? []) {
      const text = mask(String(m.text ?? ""));
      const i = text.toLowerCase().indexOf(q);
      if (i !== -1) {
        byText.push({ chat, title, snippet: snippetAround(text, i, q.length) });
        break;
      }
    }
  }
  return [...byTitle, ...byText];
}

function stamp(at) {
  if (!Number.isFinite(at)) return "";
  const d = new Date(at);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * Chat -> Markdown (title, timestamps, user and assistant messages).
 * Nudge cards are not part of the export (they are not messages).
 * @param {{ messages: { role: string, text: string, at?: number, stopped?: boolean, attachment?: { name: string } }[] }} chat
 * @param {{ title: string, exportedAt?: number, mask?: (s: string) => string,
 *   labels?: { user: string, assistant: string, exported: string, stopped: string, file: string } }} options
 */
export function formatChatMarkdown(chat, { title, exportedAt = Date.now(), mask = (s) => s, labels = {} } = {}) {
  const L = { user: "You", assistant: "MindBridge", exported: "Exported", stopped: "Stopped", file: "File", ...labels };
  const lines = [`# ${String(title ?? "").replace(/\s+/g, " ").trim() || "Chat"}`, "", `_${L.exported}: ${stamp(exportedAt)}_`, ""];
  for (const m of chat.messages ?? []) {
    const who = m.role === "user" ? L.user : L.assistant;
    const when = stamp(m.at);
    lines.push(`## ${who}${when ? ` (${when})` : ""}`, "");
    if (m.attachment?.name) lines.push(`_${L.file}: ${m.attachment.name}_`, "");
    lines.push(m.stopped ? `_${L.stopped}_` : mask(String(m.text ?? "")), "");
  }
  return `${lines.join("\n").trimEnd()}\n`;
}

/** Safe file name for the export: "mindbridge-<title>-<yyyy-mm-dd>.md". */
export function exportFileName(title, at = Date.now()) {
  const slug =
    String(title ?? "")
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "chat";
  return `mindbridge-${slug}-${stamp(at).slice(0, 10) || "export"}.md`;
}
