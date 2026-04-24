import Link from "next/link";
import type { ReactNode } from "react";

import type { BlogBlock } from "@/features/blog/lib/blog";

const INLINE_TOKEN_PATTERN = /\[([^\]]+)\]\(([^)]+)\)|`([^`]+)`|\*\*([^*]+)\*\*/g;

type BlogContentProps = {
  blocks: BlogBlock[];
};

export function BlogContent({ blocks }: BlogContentProps) {
  return (
    <>
      {blocks.map((block, index) => {
        const key = `${block.type}-${index}`;

        switch (block.type) {
          case "heading":
            return block.level === 2 ? (
              <h2 key={key}>{renderInlineMarkdown(block.text)}</h2>
            ) : (
              <h3 key={key}>{renderInlineMarkdown(block.text)}</h3>
            );
          case "paragraph":
            return <p key={key}>{renderInlineMarkdown(block.text)}</p>;
          case "quote":
            return <blockquote key={key}>{renderInlineMarkdown(block.text)}</blockquote>;
          case "list":
            return block.ordered ? (
              <ol key={key}>
                {block.items.map((item, itemIndex) => (
                  <li key={`${key}-${itemIndex}`}>{renderInlineMarkdown(item)}</li>
                ))}
              </ol>
            ) : (
              <ul key={key}>
                {block.items.map((item, itemIndex) => (
                  <li key={`${key}-${itemIndex}`}>{renderInlineMarkdown(item)}</li>
                ))}
              </ul>
            );
          case "code":
            return (
              <pre key={key}>
                <code data-language={block.language || undefined}>{block.code}</code>
              </pre>
            );
          default:
            return null;
        }
      })}
    </>
  );
}

function renderInlineMarkdown(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(INLINE_TOKEN_PATTERN)) {
    const matchIndex = match.index ?? 0;

    if (matchIndex > lastIndex) {
      nodes.push(text.slice(lastIndex, matchIndex));
    }

    const [fullMatch, linkLabel, linkHref, inlineCode, strongText] = match;
    const key = `${matchIndex}-${fullMatch.length}`;

    if (linkLabel && linkHref) {
      nodes.push(renderLink(linkLabel, linkHref, key));
    } else if (inlineCode) {
      nodes.push(<code key={key}>{inlineCode}</code>);
    } else if (strongText) {
      nodes.push(<strong key={key}>{strongText}</strong>);
    }

    lastIndex = matchIndex + fullMatch.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function renderLink(label: string, href: string, key: string) {
  const normalizedHref = href.trim();

  if (normalizedHref.startsWith("/")) {
    return (
      <Link key={key} href={normalizedHref}>
        {label}
      </Link>
    );
  }

  if (normalizedHref.startsWith("#")) {
    return (
      <a key={key} href={normalizedHref}>
        {label}
      </a>
    );
  }

  if (
    normalizedHref.startsWith("https://") ||
    normalizedHref.startsWith("http://") ||
    normalizedHref.startsWith("mailto:") ||
    normalizedHref.startsWith("tel:")
  ) {
    const isExternal =
      normalizedHref.startsWith("https://") || normalizedHref.startsWith("http://");

    return (
      <a
        key={key}
        href={normalizedHref}
        rel={isExternal ? "noreferrer" : undefined}
        target={isExternal ? "_blank" : undefined}
      >
        {label}
      </a>
    );
  }

  return <span key={key}>{label}</span>;
}
