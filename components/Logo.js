// components/Logo.js
// Original MindBridge mark: two nodes joined by an arch (a bridge),
// on a gradient tile (indigo -> teal, the app's single accent family).

import { useId } from "react";

export default function Logo({ className = "h-8 w-8", title }) {
  const gradientId = `mb-logo-${useId().replace(/:/g, "")}`;
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : "true"}
      focusable="false"
    >
      {title && <title>{title}</title>}
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#4f46e5" />
          <stop offset="1" stopColor="#0ea5a4" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${gradientId})`} />
      <path d="M7 21c2.5-7 15.5-7 18 0" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      <path
        d="M11 21v-3.2M16 21v-5M21 21v-3.2"
        stroke="#fff"
        strokeOpacity="0.8"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="7" cy="21" r="2.6" fill="#fff" />
      <circle cx="25" cy="21" r="2.6" fill="#fff" />
    </svg>
  );
}
