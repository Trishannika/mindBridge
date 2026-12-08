"use client";

// components/Modal.js
// Accessible modal dialog: focus moves inside, Tab stays inside, Escape calls
// onClose (if given), focus returns to the previously focused element.

import { useEffect, useId, useRef } from "react";

export default function Modal({ title, children, actions, onClose, wide = false }) {
  const ref = useRef(null);
  const titleId = useId();
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Runs once while the dialog is open (not on every parent render).
  useEffect(() => {
    const previous = document.activeElement;
    const el = ref.current;
    const focusables = () =>
      [...el.querySelectorAll('button, a[href], input, textarea, [tabindex]:not([tabindex="-1"])')].filter(
        (n) => !n.disabled,
      );
    focusables()[0]?.focus();
    function onKey(e) {
      if (e.key === "Escape" && onCloseRef.current) {
        e.stopPropagation();
        onCloseRef.current();
      } else if (e.key === "Tab") {
        const list = focusables();
        if (list.length === 0) return;
        const first = list[0];
        const last = list[list.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[70] flex animate-fade-in items-center justify-center bg-overlay p-4">
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`w-full ${wide ? "max-w-[560px]" : "max-w-[440px]"} animate-dialog-in rounded-[var(--radius-lg)] border border-line bg-surface p-6 text-fg shadow-lg`}
      >
        <h2 id={titleId} className="text-heading font-semibold">
          {title}
        </h2>
        <div className="mt-2 text-item leading-relaxed">{children}</div>
        {actions && <div className="mt-5 flex flex-wrap justify-end gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export const modalButton = {
  primary:
    "inline-flex h-9 items-center rounded-control bg-primary px-4 text-item font-medium text-primary-fg transition-colors hover:bg-primary-hover active:bg-primary-hover",
  secondary:
    "inline-flex h-9 items-center rounded-control border border-line bg-surface px-4 text-item font-medium transition-colors hover:bg-hover active:bg-surface-3",
};
