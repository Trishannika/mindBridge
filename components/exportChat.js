"use client";

// components/exportChat.js
// "Export chat (Markdown)": builds the .md file in the browser and downloads
// it. No network call. Personal data is masked the same way as on screen.

import { exportFileName, formatChatMarkdown } from "../lib/chatTools.js";
import { sanitize } from "../lib/sanitizer.js";
import { chatTitle } from "./appStore.js";
import { UI } from "./uiText.js";
import { toast } from "./toast.js";

export function downloadChatMarkdown(chat, lang) {
  if (!chat) return;
  const t = UI[lang] ?? UI.en;
  const title = chatTitle(chat, t.untitled);
  const md = formatChatMarkdown(chat, { title, mask: sanitize, labels: t.exportLabels });
  const url = URL.createObjectURL(new Blob([md], { type: "text/markdown;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = exportFileName(title);
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast("exported");
}
