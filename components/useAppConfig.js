"use client";

// components/useAppConfig.js
// Reads GET /api/config once per page load: { modelLabel, geminiEnabled,
// demoOnly, allowImages }. No secrets. null until loaded; on failure the
// safest values (Fallback mode, no images) are used.

import { useSyncExternalStore } from "react";

const SAFE = Object.freeze({ modelLabel: "Fallback mode", geminiEnabled: false, demoOnly: false, allowImages: false });

let config = null;
let started = false;
const listeners = new Set();

function load() {
  if (started) return;
  started = true;
  fetch("/api/config", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : SAFE))
    .catch(() => SAFE)
    .then((data) => {
      config = {
        modelLabel: typeof data?.modelLabel === "string" ? data.modelLabel : SAFE.modelLabel,
        geminiEnabled: data?.geminiEnabled === true,
        demoOnly: data?.demoOnly === true,
        allowImages: data?.allowImages === true && data?.demoOnly !== true,
      };
      listeners.forEach((l) => l());
    });
}

function subscribe(listener) {
  listeners.add(listener);
  load();
  return () => listeners.delete(listener);
}

/** @returns {null | { modelLabel: string, geminiEnabled: boolean, demoOnly: boolean, allowImages: boolean }} */
export function useAppConfig() {
  return useSyncExternalStore(subscribe, () => config, () => null);
}
