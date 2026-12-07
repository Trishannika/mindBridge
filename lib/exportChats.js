// lib/exportChats.js
// Settings > Data > "Export chats on this device": builds a JSON document of
// the chats saved for the current session in this browser. Pure, no network.
// The component (components/SettingsDialog.js) turns it into a file download
// with a Blob; nothing is sent to the server. Temporary chats are never saved,
// so they are not exported. Image data is never stored, so it is never exported.

export const EXPORT_FORMAT = "mindvero-chats";
export const EXPORT_VERSION = 1;

/**
 * @param {Array<object>} chats  state.chats
 * @param {{ now?: number, mask?: (text: string) => string, title?: (chat: object) => string,
 *   messageText?: (message: object) => string }} opts
 *   messageText: the shown text (seeded demo messages are stored by id, not as text).
 */
export function buildChatsExport(
  chats,
  { now = Date.now(), mask = (t) => t, title = () => "", messageText = (m) => m.text } = {},
) {
  const list = (Array.isArray(chats) ? chats : []).filter((c) => c && Array.isArray(c.messages) && !c.temporary);
  return {
    format: EXPORT_FORMAT,
    version: EXPORT_VERSION,
    exportedAt: new Date(now).toISOString(),
    note: "Saved from this browser only. MindVero keeps no copy of these chats on a server.",
    chats: list.map((c) => ({
      title: title(c),
      updatedAt: Number.isFinite(c.updatedAt) ? new Date(c.updatedAt).toISOString() : null,
      ...(c.seed || c.readOnly ? { demo: true } : {}),
      messages: c.messages
        .filter((m) => m && (m.role === "user" || m.role === "bot"))
        .map((m) => ({ m, text: messageText(m) }))
        .filter(({ text }) => typeof text === "string" && text !== "")
        .map(({ m, text }) => ({
          role: m.role === "bot" ? "assistant" : "user",
          text: mask(text),
          at: Number.isFinite(m.at) ? new Date(m.at).toISOString() : null,
          ...(m.attachment?.name ? { file: m.attachment.name } : {}),
        })),
    })),
  };
}

/** File name like mindvero-chats-2026-12-08.json */
export function chatsExportFileName(now = Date.now()) {
  return `mindvero-chats-${new Date(now).toISOString().slice(0, 10)}.json`;
}
