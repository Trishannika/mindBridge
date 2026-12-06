"use client";

// components/DebugPanel.js
// Shown only with ?debug=1. Fake hour and fake session length for testing
// the break trigger. Values live in memory only.

import { useEffect, useState } from "react";
import { actions, useAppState } from "./appStore.js";

export default function DebugPanel() {
  const s = useAppState();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30 * 1000);
    return () => clearInterval(timer);
  }, []);

  const realSessionMinutes = Math.floor((now - s.sessionStart) / 60000);
  const input =
    "w-16 rounded-md border border-zinc-300 bg-white px-1.5 py-0.5 dark:border-zinc-700 dark:bg-zinc-900";

  return (
    <details className="rounded-xl border border-dashed border-violet-400 px-3 py-2 text-xs dark:border-violet-500">
      <summary className="cursor-pointer select-none font-semibold text-violet-800 dark:text-violet-300">
        Debug (?debug=1)
      </summary>
      <div className="mt-2 flex flex-col gap-2">
        <label className="flex items-center justify-between gap-2">
          Fake hour (0-23)
          <input
            type="number"
            min="0"
            max="23"
            value={s.fakeHour}
            onChange={(e) => actions.setDebugField("fakeHour", e.target.value)}
            placeholder={String(new Date(now).getHours())}
            className={input}
          />
        </label>
        <label className="flex items-center justify-between gap-2">
          Fake session minutes
          <input
            type="number"
            min="0"
            value={s.fakeSession}
            onChange={(e) => actions.setDebugField("fakeSession", e.target.value)}
            placeholder={String(realSessionMinutes)}
            className={input}
          />
        </label>
        <p className="text-zinc-600 dark:text-zinc-400">
          Real session: {realSessionMinutes} min · low-mood phrase count: {s.lowMoodCount} · nudges
          shown: {s.nudgeHistory.length}. Leave a field empty to use the real value.
        </p>
      </div>
    </details>
  );
}
