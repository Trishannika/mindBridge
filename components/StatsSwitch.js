"use client";

// components/StatsSwitch.js
// Opt-in switch for anonymous nudge statistics (OFF by default).
// Used in the Settings popover and on the Privacy page.
// The switch is always available, also in DEMO_ONLY mode.

import { useState } from "react";
import { UI } from "./uiText.js";
import { actions, useAppState } from "./appStore.js";
import { deleteMyEvents } from "../lib/telemetry.js";

/** @param {{ idPrefix: string, showDelete?: boolean }} props */
export default function StatsSwitch({ idPrefix, showDelete = false }) {
  const s = useAppState();
  const t = UI[s.lang];
  const [deleteStatus, setDeleteStatus] = useState(null); // null | "busy" | "failed" | number
  const switchId = `${idPrefix}-share-stats`;
  const hintId = `${idPrefix}-share-stats-hint`;

  async function handleDeleteShared() {
    setDeleteStatus("busy");
    const n = await deleteMyEvents();
    setDeleteStatus(n === null ? "failed" : n);
  }

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <label htmlFor={switchId} className="text-item leading-snug">
          {t.shareStats}
        </label>
        <button
          id={switchId}
          type="button"
          role="switch"
          aria-checked={s.shareStats}
          aria-describedby={hintId}
          onClick={() => actions.setShareStats(!s.shareStats)}
          className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
            s.shareStats ? "bg-primary" : "bg-muted"
          }`}
        >
          <span
            aria-hidden="true"
            className={`inline-block h-4 w-4 rounded-full bg-primary-fg shadow transition-transform ${
              s.shareStats ? "translate-x-4" : "translate-x-0.5"
            }`}
          />
        </button>
      </div>
      <p id={hintId} className="mt-1 text-caption text-muted">
        {t.shareStatsHint}
      </p>
      {showDelete && (
        <>
          <button
            type="button"
            onClick={handleDeleteShared}
            disabled={deleteStatus === "busy"}
            className="mt-1.5 rounded-control text-caption text-muted underline underline-offset-2 hover:text-fg disabled:opacity-60"
          >
            {t.deleteShared}
          </button>
          <p role="status" className="text-caption text-muted">
            {deleteStatus === "failed"
              ? t.deleteFailed
              : typeof deleteStatus === "number"
                ? t.deletedShared(deleteStatus)
                : ""}
          </p>
        </>
      )}
    </div>
  );
}
