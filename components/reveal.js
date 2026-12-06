"use client";

// components/reveal.js
// Progressive reveal of a bot reply that is ALREADY complete and filtered.
// Purely visual: the full text is in the message from the start.
// - ~1 second, never longer than 2 seconds, word by word.
// - Clicking the message or pressing Esc shows everything at once.
// - Off when prefers-reduced-motion is set.
// Only replies that arrive in this page session are revealed (ids are kept
// in memory, never stored), so old chats always show in full.

import { useCallback, useEffect, useState } from "react";

const pending = new Set();

const TARGET_MS = 1000;
const MAX_MS = 2000;

/** Marks a new bot message id for the reveal animation. */
export function markForReveal(id) {
  pending.add(id);
}

function reducedMotion() {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return true;
  }
}

/** Duration for a reply: about 1 s, a little longer for very long replies, max 2 s. */
export function revealDuration(wordCount) {
  return Math.min(MAX_MS, Math.max(TARGET_MS, wordCount * 8));
}

/**
 * @returns {{ text: string, revealing: boolean, finish: () => void }}
 */
export function useReveal(id, fullText) {
  const [active, setActive] = useState(() => pending.has(id) && !reducedMotion());
  const [shown, setShown] = useState(0);
  const words = active ? fullText.split(/(\s+)/) : null;

  const finish = useCallback(() => {
    pending.delete(id);
    setActive(false);
  }, [id]);

  useEffect(() => {
    if (!active) return;
    const tokens = fullText.split(/(\s+)/);
    const duration = revealDuration(Math.ceil(tokens.length / 2));
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const progress = Math.min(1, (now - start) / duration);
      setShown(Math.ceil(tokens.length * progress));
      if (progress < 1) frame = requestAnimationFrame(step);
      else finish();
    });
    function onKey(e) {
      if (e.key === "Escape") finish();
    }
    document.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKey);
    };
  }, [active, fullText, finish]);

  if (!active) return { text: fullText, revealing: false, finish };
  return { text: words.slice(0, shown).join(""), revealing: true, finish };
}
