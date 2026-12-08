"use client";

// components/Markdown.js
// Renders bot replies as markdown (react-markdown + remark-gfm).
// Raw HTML is never rendered: no rehype-raw, and skipHtml drops any HTML in the text.
// Links to other sites open in a new tab with rel="noopener noreferrer"; links
// inside the app (for example /support in a fixed reply) stay in the same tab.

import ReactMarkdown from "react-markdown";
import Link from "next/link";
import remarkGfm from "remark-gfm";
import { Check, Copy } from "lucide-react";
import { useCopy } from "./useCopy.js";

function CodeBlock({ language, code, labels }) {
  const { copied, copy } = useCopy();
  return (
    <div className="my-4 overflow-hidden rounded-card border border-line bg-code text-code-fg">
      <div className="flex h-9 items-center justify-between border-b border-line pl-4 pr-2 text-caption text-muted">
        <span className="font-mono">{language || labels.code}</span>
        <button
          type="button"
          onClick={() => copy(code)}
          aria-label={copied ? labels.copied : labels.copyCode}
          className="inline-flex h-7 items-center gap-1.5 rounded-control px-2 text-caption font-medium text-muted transition-colors hover:bg-hover hover:text-fg active:bg-surface-3"
        >
          {copied ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
          <span>{copied ? labels.copied : labels.copy}</span>
        </button>
      </div>
      <pre className="overflow-x-auto px-4 py-3 font-mono text-[13px] leading-[1.6]">
        <code>{code}</code>
      </pre>
    </div>
  );
}

/** Removes react-markdown's `node` prop so it never reaches the DOM. */
function clean(props) {
  const rest = { ...props };
  delete rest.node;
  return rest;
}

function buildComponents(labels) {
  return {
    p: (props) => <p className="my-3 first:mt-0 last:mb-0" {...clean(props)} />,
    em: (props) => <em className="italic" {...clean(props)} />,
    a: (props) => {
      const { href = "", ...rest } = clean(props);
      const cls = "text-accent underline decoration-accent/40 underline-offset-2 transition-colors hover:decoration-accent";
      if (/^\/(?!\/)/.test(href)) return <Link href={href} className={cls} {...rest} />;
      return <a href={href} {...rest} target="_blank" rel="noopener noreferrer" className={cls} />;
    },
    strong: (props) => <strong className="font-semibold" {...clean(props)} />,
    ul: (props) => <ul className="my-3 list-disc space-y-1.5 pl-5 marker:text-muted" {...clean(props)} />,
    ol: (props) => <ol className="my-3 list-decimal space-y-1.5 pl-5 marker:text-muted" {...clean(props)} />,
    li: (props) => <li className="pl-1" {...clean(props)} />,
    h1: (props) => <h3 className="mb-2 mt-5 text-heading font-semibold first:mt-0" {...clean(props)} />,
    h2: (props) => <h3 className="mb-2 mt-5 text-heading font-semibold first:mt-0" {...clean(props)} />,
    h3: (props) => <h4 className="mb-1.5 mt-4 text-heading font-semibold first:mt-0" {...clean(props)} />,
    h4: (props) => <h4 className="mb-1.5 mt-4 text-body font-semibold first:mt-0" {...clean(props)} />,
    blockquote: (props) => <blockquote className="my-3 border-l-[3px] border-accent/40 pl-3 text-muted" {...clean(props)} />,
    hr: () => <hr className="my-5 border-line" />,
    table: (props) => (
      <div className="my-4 overflow-x-auto rounded-card border border-line">
        <table className="w-full border-collapse text-item tabular-nums" {...clean(props)} />
      </div>
    ),
    th: (props) => <th className="border-b border-line bg-surface-2 px-3 py-2 text-left font-medium text-muted" {...clean(props)} />,
    td: (props) => <td className="border-b border-line px-3 py-2 align-top [tr:last-child>&]:border-b-0" {...clean(props)} />,
    // Inline code (block code is rendered by `pre` -> CodeBlock).
    code: ({ className, ...props }) => (
      <code className={`rounded-control border border-line bg-surface-2 px-1.5 py-px font-mono text-[0.875em] ${className ?? ""}`} {...clean(props)} />
    ),
    pre: ({ children }) => {
      const props = children?.props ?? {};
      const language = /language-([\w-]+)/.exec(props.className ?? "")?.[1] ?? "";
      const code = String(props.children ?? "").replace(/\n$/, "");
      return <CodeBlock language={language} code={code} labels={labels} />;
    },
  };
}

/** @param {{ text: string, labels: { code: string, copy: string, copyCode: string, copied: string } }} props */
export default function Markdown({ text, labels }) {
  return (
    <div className="measure break-words text-body text-bot">
      <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml components={buildComponents(labels)}>
        {text}
      </ReactMarkdown>
    </div>
  );
}
