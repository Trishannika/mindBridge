import { test } from "node:test";
import assert from "node:assert/strict";
import { exportFileName, formatChatMarkdown, searchChats, splitPinned, timeGreeting, timeOfDay, togglePin } from "./chatTools.js";

test("timeOfDay boundaries", () => {
  assert.deepEqual([4, 5, 11, 12, 16, 17, 20, 21, 0, 23].map(timeOfDay), [
    "night", "morning", "morning", "afternoon", "afternoon", "evening", "evening", "night", "night", "night",
  ]);
});

test("timeGreeting in English and Bangla", () => {
  assert.equal(timeGreeting(18, "en"), "Good evening");
  assert.equal(timeGreeting(18, "bn"), "শুভ সন্ধ্যা");
  assert.equal(timeGreeting(8, "bn"), "শুভ সকাল");
  assert.equal(timeGreeting(14, "xx"), "Good afternoon");
});

const chats = [
  { id: "a", messages: [{ role: "user", text: "Explain TCP handshakes" }] },
  { id: "b", messages: [{ role: "user", text: "Photosynthesis steps" }, { role: "bot", text: "Light reactions use TCP? no." }] },
  { id: "c", messages: [{ role: "user", text: "Call me on 01712345678" }] },
];
const title = (c) => c.messages[0].text;

test("pin ordering: pinned first in pin order, others keep order, unknown ids ignored", () => {
  const { pinned, others } = splitPinned(chats, ["c", "zzz", "a", "c"]);
  assert.deepEqual(pinned.map((c) => c.id), ["c", "a"]);
  assert.deepEqual(others.map((c) => c.id), ["b"]);
  assert.deepEqual(togglePin(["a"], "b"), ["b", "a"]);
  assert.deepEqual(togglePin(["b", "a"], "b"), ["a"]);
});

test("searchChats: title matches first, then message text, case-insensitive", () => {
  const r = searchChats(chats, "tcp", title);
  assert.deepEqual(r.map((x) => x.chat.id), ["a", "b"]);
  assert.equal(r[0].snippet, null);
  assert.match(r[1].snippet, /TCP/);
  assert.equal(searchChats(chats, "  ", title).length, 3);
  assert.equal(searchChats(chats, "nothing-here", title).length, 0);
});

test("searchChats uses the mask (personal data is not searchable or shown)", () => {
  const mask = (s) => s.replace(/\d{11}/g, "[phone]");
  assert.equal(searchChats(chats, "01712", () => "untitled", mask).length, 0);
});

test("formatChatMarkdown: title, timestamps, roles, attachment name, stopped, mask", () => {
  const at = new Date(2026, 11, 7, 9, 5).getTime();
  const md = formatChatMarkdown(
    {
      messages: [
        { role: "user", text: "Hi 01712345678", at, attachment: { name: "notes.txt" } },
        { role: "bot", text: "**Hello**", at },
        { role: "bot", text: "", stopped: true },
      ],
    },
    { title: "My  chat\n", exportedAt: at, mask: (s) => s.replace(/\d{11}/g, "[phone]") },
  );
  assert.equal(
    md,
    "# My chat\n\n_Exported: 2026-12-07 09:05_\n\n## You (2026-12-07 09:05)\n\n_File: notes.txt_\n\nHi [phone]\n\n## MindBridge (2026-12-07 09:05)\n\n**Hello**\n\n## MindBridge\n\n_Stopped_\n",
  );
});

test("exportFileName is safe", () => {
  const at = new Date(2026, 11, 7).getTime();
  assert.equal(exportFileName("What is a BST? / ../x", at), "mindbridge-what-is-a-bst-x-2026-12-07.md");
  assert.equal(exportFileName("", at), "mindbridge-chat-2026-12-07.md");
  assert.equal(exportFileName("নতুন চ্যাট", at), "mindbridge-নতুন-চ্যাট-2026-12-07.md");
});
