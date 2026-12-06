// components/Logo.js
// Original MindBridge mark: two nodes joined by an arch (a bridge).

export default function Logo({ className = "h-8 w-8", title }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : "true"}
      focusable="false"
    >
      {title && <title>{title}</title>}
      <rect width="32" height="32" rx="9" className="fill-teal-700 dark:fill-teal-500" />
      <path
        d="M7 21c2.5-7 15.5-7 18 0"
        fill="none"
        strokeWidth="2.4"
        strokeLinecap="round"
        className="stroke-white dark:stroke-zinc-950"
      />
      <path
        d="M11 21v-3.2M16 21v-5M21 21v-3.2"
        strokeWidth="1.6"
        strokeLinecap="round"
        className="stroke-white/80 dark:stroke-zinc-950/80"
      />
      <circle cx="7" cy="21" r="2.6" className="fill-white dark:fill-zinc-950" />
      <circle cx="25" cy="21" r="2.6" className="fill-white dark:fill-zinc-950" />
    </svg>
  );
}
