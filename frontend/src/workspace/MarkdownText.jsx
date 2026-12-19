import { createContext, useContext, useId, memo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import "./MarkdownText.css";

const Sources = createContext({});

// Source numbers restart for every answer. Keep navigation local to that answer
// rather than changing the hash used by the app router.
export function CitationScope({ citations, children }) {
  const prefix = useId();
  return (
    <Sources.Provider value={{ prefix, citations }}>
      {children}
    </Sources.Provider>
  );
}

export function SourceRow({ index, children }) {
  const { prefix } = useContext(Sources);
  return (
    <div className="reference" tabIndex={-1} id={prefix + "-" + index}>
      {children}
    </div>
  );
}

export function Citation({ id }) {
  const { prefix, citations } = useContext(Sources);
  const index = citations?.findIndex((c) => c.source_id === id) ?? -1;
  if (index === -1) return "[" + id + "]";
  const source = citations[index];
  const target = prefix + "-" + index;
  const label = [
    source.title || source.citation,
    source.page_number && "Page " + source.page_number,
  ]
    .filter(Boolean)
    .join(" · ");
  function reveal() {
    const row = document.getElementById(target);
    row?.focus({ preventScroll: true });
    row?.scrollIntoView({ block: "center" });
  }
  return (
    <button
      type="button"
      className="source-tag"
      onClick={reveal}
      aria-controls={target}
      aria-label={"Show source " + id + " " + label}
      title={label}
    >
      [{id}]
    </button>
  );
}

const citationGroup = /\[\s*(S\d+(?:\s*,\s*S\d+)*)\s*\]/g;

// Work on parsed text nodes so Markdown links, code and HTML are never rewritten.
function citationPlugin() {
  function visit(node) {
    if (!node.children || ["pre", "code", "a"].includes(node.tagName)) return;
    node.children = node.children.flatMap((child) => {
      if (child.type !== "text") {
        visit(child);
        return child;
      }
      const parts = [];
      let start = 0;
      for (const match of child.value.matchAll(citationGroup)) {
        if (match.index > start)
          parts.push({
            type: "text",
            value: child.value.slice(start, match.index),
          });
        for (const id of match[1].split(/\s*,\s*/)) {
          parts.push({
            type: "element",
            tagName: "cite",
            properties: {},
            children: [{ type: "text", value: id }],
          });
        }
        start = match.index + match[0].length;
      }
      if (!start) return child;
      if (start < child.value.length)
        parts.push({ type: "text", value: child.value.slice(start) });
      return parts;
    });
  }
  return visit;
}

function SafeLink({ href, children }) {
  // A generated link labelled S1 must never override the trusted citation.
  if (typeof children === "string" && /^S\d+$/.test(children))
    return <Citation id={children} />;
  if (!/^https?:\/\//i.test(href)) return children;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow">
      {children}
    </a>
  );
}

const components = {
  a: SafeLink,
  cite: ({ children }) => <Citation id={children} />,
  table: ({ children }) => (
    <div
      className="answer-table"
      tabIndex={0}
      role="region"
      aria-label="Response table"
    >
      <table>{children}</table>
    </div>
  ),
};
const inlineTags = ["strong", "em", "del", "a", "code", "cite", "br"];
const blockTags = [
  ...inlineTags,
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "p",
  "blockquote",
  "hr",
  "ol",
  "ul",
  "li",
  "input",
  "pre",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
];
const remarkPlugins = [remarkGfm];
const rehypePlugins = [citationPlugin];

export const MarkdownText = memo(function MarkdownText({
  children,
  inline = false,
}) {
  if (!children) return null;
  const Wrapper = inline ? "span" : "div";
  return (
    <Wrapper className={inline ? "markdown-inline" : "markdown"}>
      <ReactMarkdown
        skipHtml
        allowedElements={inline ? inlineTags : blockTags}
        unwrapDisallowed
        remarkPlugins={remarkPlugins}
        rehypePlugins={rehypePlugins}
        components={components}
      >
        {children}
      </ReactMarkdown>
    </Wrapper>
  );
});
