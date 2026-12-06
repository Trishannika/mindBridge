// components/PageContainer.js
// Shared container for Demo, Support, Privacy and Insights:
// max width 880px, 24px padding, 20px/600 title, 14px muted description.

export default function PageContainer({ title, intro, children, wide = false }) {
  return (
    <main className={`mx-auto w-full px-4 py-6 sm:p-6 ${wide ? "max-w-[1120px]" : "max-w-[880px]"}`}>
      <h1 className="text-title font-semibold">{title}</h1>
      {intro && <p className="mt-1.5 max-w-[680px] text-item text-muted">{intro}</p>}
      {children}
    </main>
  );
}

/** Card style shared by the pages: 12px radius, 1px hairline border, no shadow. */
export const card = "rounded-card border border-line bg-surface";

/** Section label: 13px / 500, uppercase, muted, 0.04em tracking. */
export const sectionLabel = "section-label";

/** Buttons shared by the pages (36px; small 32px). */
export const button = {
  secondary:
    "inline-flex h-9 items-center gap-1.5 rounded-control border border-line bg-surface px-3.5 text-item font-medium text-fg transition-colors hover:bg-subtle",
  secondarySmall:
    "inline-flex h-8 items-center gap-1.5 rounded-control border border-line bg-surface px-3 text-label font-medium text-fg transition-colors hover:bg-subtle",
};
