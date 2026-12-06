"use client";

// components/useCopy.js
// Copies text to the clipboard and reports "copied" for 1.5 s (checkmark feedback).

import { useEffect, useState } from "react";

export function useCopy() {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(id);
  }, [copied]);

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      // Clipboard blocked: no feedback, nothing breaks.
    }
  }

  return { copied, copy };
}
