// components/Logo.js
// Original MindBridge mark: a person's head above a bridge, on a gradient
// tile (indigo -> sky, the app's single accent family). Same drawing as
// app/icon.svg (favicon). Each instance gets its own gradient id, so several
// logos can share one page.
//
// Props: size (px, default 28), withWordmark (adds "MindBridge" 16px/600),
// className (extra classes on the svg), title (accessible name; otherwise
// the mark is decorative).

import { useId } from "react";

export default function Logo({ size = 28, withWordmark = false, className = "", title }) {
  const gradientId = `mb-logo-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const mark = (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      className={`shrink-0 ${className}`}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : "true"}
      focusable="false"
    >
      {title && <title>{title}</title>}
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#4F46E5" />
          <stop offset="1" stopColor="#0EA5E9" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${gradientId})`} />
      <circle cx="16" cy="10.5" r="3" fill="#fff" />
      <path d="M6 22C6 15.5 26 15.5 26 22" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M5 23.5H27" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      <path
        d="M11 18.3V23.5M16 17.3V23.5M21 18.3V23.5"
        stroke="#fff"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity=".75"
      />
    </svg>
  );
  if (!withWordmark) return mark;
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      {mark}
      <span className="truncate text-[16px] font-semibold tracking-[-0.01em] text-fg">MindBridge</span>
    </span>
  );
}
