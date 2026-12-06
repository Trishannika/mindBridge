"use client";

// components/Markdown.js
// Renders bot replies as markdown (react-markdown + remark-gfm).
// Raw HTML is never rendered: no rehype-raw, and skipHtml drops any HTML in the text.
// Links open in a new tab with rel="noopener noreferrer".

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy } from "lucide-react";
import { useCopy } from "./useCopy.js";

function CodeBlock({ language, code, labels }) {
  const { copied, copy } = useCopy();
  return (
    <div className="my-3 overflow-hidden rounded-card border border-line bg-code text-code-fg">
      <div className="flex h-8 items-center justify-between border-b border-white/10 px-3 text-caption text-white/70">
        <span>{language || labels.code}</span>
        <button
          type="button"
          onClick={() => copy(code)}
          aria-label={copied ? labels.copied : labels.copyCode}
          className="inline-flex h-6 items-center gap-1 rounded-control px-1.5 text-caption text-white/80 hover:bg-white/10 hover:text-white"
        >
          {copied ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
          <span>{copied ? labels.copied : labels.copy}</span>
        </button>
      </div>
      <pre className="overflow-x-auto p-3 text-[13px] leading-relaxed">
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
    a: (props) => (
      <a {...clean(props)} target="_blank" rel="noopener noreferrer" className="font-medium text-accent underline underline-offset-2" />
    ),
    strong: (props) => <strong className="font-semibold" {...clean(props)} />,
    ul: (props) => <ul className="my-3 list-disc space-y-1 pl-5" {...clean(props)} />,
    ol: (props) => <ol className="my-3 list-decimal space-y-1 pl-5" {...clean(props)} />,
    li: (props) => <li className="pl-1" {...clean(props)} />,
    h1: (props) => <h3 className="mb-2 mt-4 text-[16px] font-semibold first:mt-0" {...clean(props)} />,
    h2: (props) => <h3 className="mb-2 mt-4 text-[16px] font-semibold first:mt-0" {...clean(props)} />,
    h3: (props) => <h4 className="mb-1.5 mt-3 text-body font-semibold first:mt-0" {...clean(props)} />,
    h4: (props) => <h4 className="mb-1.5 mt-3 text-body font-semibold first:mt-0" {...clean(props)} />,
    blockquote: (props) => <blockquote className="my-3 border-l-2 border-line pl-3 text-muted" {...clean(props)} />,
    hr: () => <hr className="my-4 border-line" />,
    table: (props) => (
      <div className="my-3 overflow-x-auto rounded-card border border-line">
        <table className="w-full border-collapse text-item" {...clean(props)} />
      </div>
    ),
    thead: (props) => <thead className="bg-hover" {...clean(props)} />,
    th: (props) => <th className="border-b border-line px-3 py-2 text-left font-semibold" {...clean(props)} />,
    td: (props) => <td className="border-b border-line px-3 py-2 align-top" {...clean(props)} />,
    code: ({ className, ...props }) => (
      <code className={`rounded bg-hover px-1 py-0.5 font-mono text-[13px] ${className ?? ""}`} {...clean(props)} />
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
    <div className="break-words text-body">
      <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml components={buildComponents(labels)}>
        {text}
      </ReactMarkdown>
    </div>
  );
}
