// lib/scrollPlan.js
// Where the message list should scroll after a change (components/ChatView.js).
// Pure, so it can be tested without a browser.
//
// - Opening a conversation (first render, login, switching chats, opening a
//   seeded demo) starts at the TOP. Opening never jumps to the bottom.
//   Sending the first message of a new chat is not an "open".
// - The user's own new message scrolls to the bottom (they just sent it).
// - Other new content (a reply arriving, the typing dots, a nudge card)
//   follows to the bottom only if the user was already near the bottom.
// - Anything else keeps the current position.

/**
 * @typedef {{ chatId: string | null, count: number, typing: boolean, pending: boolean, lastRole: string | null }} ListState
 * @param {ListState | null} prev  state at the last render (null = first render)
 * @param {ListState} next         state now
 * @param {boolean} nearBottom     was the user within ~80px of the bottom?
 * @returns {"top" | "bottom" | "keep"}
 */
export function scrollPlan(prev, next, nearBottom) {
  // The first message of a NEW chat creates its id (null -> id): not an "open".
  const created = prev && prev.chatId === null && prev.count === 0 && next.chatId !== null && next.count <= 1;
  if (!prev || (prev.chatId !== next.chatId && !created)) return "top";
  const grew = next.count > prev.count;
  if (grew && next.lastRole === "user") return "bottom";
  const arriving = grew || (next.typing && !prev.typing) || (next.pending !== prev.pending && !next.pending);
  if (arriving) return nearBottom ? "bottom" : "keep";
  return "keep";
}
