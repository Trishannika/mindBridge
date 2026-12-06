// components/PageContainer.js
// Shared container for Demo, Support, Privacy and Insights:
// max width 896px, consistent padding, 20px page title, optional intro line.

export default function PageContainer({ title, intro, children }) {
  return (
    <main className="mx-auto w-full max-w-[896px] px-4 py-6 sm:px-6 sm:py-8">
      <h1 className="text-title font-semibold">{title}</h1>
      {intro && <p className="mt-1 max-w-[680px] text-item text-muted">{intro}</p>}
      {children}
    </main>
  );
}

/** Card style shared by the pages: 12px radius, 1px border. */
export const card = "rounded-card border border-line bg-surface";
