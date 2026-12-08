// components/Skeleton.js
// Placeholder blocks while something loads. A soft shimmer; static with
// prefers-reduced-motion. Decorative only: the loading container carries
// aria-busy and, where useful, a screen-reader text.

export function Skeleton({ className = "" }) {
  return <span aria-hidden="true" className={`skeleton-shimmer block rounded-control ${className}`} />;
}

/** A few chat-like rows (used while the chat view hydrates). */
export function ChatSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-6 px-4 pt-8">
      <Skeleton className="ml-auto h-10 w-2/5 rounded-bubble" />
      <div className="flex gap-3.5">
        <Skeleton className="h-7 w-7 shrink-0 rounded-control" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-3.5 w-11/12" />
          <Skeleton className="h-3.5 w-4/5" />
          <Skeleton className="h-3.5 w-3/5" />
        </div>
      </div>
    </div>
  );
}
