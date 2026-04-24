import { promises as fs } from "node:fs";
import path from "node:path";
import { cache } from "react";

import { slugify } from "@/lib/slugs";

const BLOG_DIRECTORY = path.join(process.cwd(), "content", "blog");
const BLOG_FILE_EXTENSION = ".md";
const EXCLUDED_FILENAMES = new Set(["README.md"]);
const DEFAULT_AUTHOR = "Corgi Reviews Team";

export const BLOG_SHOWS_DRAFTS = process.env.NODE_ENV !== "production";

export type BlogBlock =
  | {
      type: "paragraph";
      text: string;
    }
  | {
      type: "heading";
      level: 2 | 3;
      text: string;
    }
  | {
      type: "list";
      ordered: boolean;
      items: string[];
    }
  | {
      type: "quote";
      text: string;
    }
  | {
      type: "code";
      code: string;
      language: string;
    };

export type BlogPost = {
  slug: string;
  title: string;
  description: string;
  publishedAt: string;
  updatedAt?: string;
  author: string;
  tags: string[];
  featured: boolean;
  draft: boolean;
  readingMinutes: number;
  body: string;
  content: BlogBlock[];
};

export type BlogPostSummary = Omit<BlogPost, "body" | "content">;

type FrontmatterMap = Record<string, string>;

const loadBlogPosts = cache(async (): Promise<BlogPost[]> => {
  const filenames = await fs.readdir(BLOG_DIRECTORY);
  const postFilenames = filenames.filter(isBlogFilename);
  const posts = await Promise.all(postFilenames.map(readBlogPostFile));

  return posts.sort((left, right) => Date.parse(right.publishedAt) - Date.parse(left.publishedAt));
});

export async function getAllBlogPosts(): Promise<BlogPostSummary[]> {
  return (await loadBlogPosts()).filter(shouldIncludePost).map(toBlogPostSummary);
}

export async function getFeaturedBlogPost(): Promise<BlogPostSummary | undefined> {
  const posts = await getAllBlogPosts();
  return posts.find((post) => post.featured) ?? posts[0];
}

export async function getBlogPost(slug: string): Promise<BlogPost | undefined> {
  const normalizedSlug = slugify(slug);
  if (!normalizedSlug) {
    return undefined;
  }

  const post = (await loadBlogPosts()).find((entry) => entry.slug === normalizedSlug);

  if (!post || !shouldIncludePost(post)) {
    return undefined;
  }

  return post;
}

export async function getBlogStaticParams(): Promise<Array<{ slug: string }>> {
  return (await getAllBlogPosts()).map((post) => ({
    slug: post.slug,
  }));
}

export function formatBlogDate(date: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(date));
}

function isBlogFilename(filename: string): boolean {
  return (
    filename.endsWith(BLOG_FILE_EXTENSION) &&
    !filename.startsWith("_") &&
    !EXCLUDED_FILENAMES.has(filename)
  );
}

async function readBlogPostFile(filename: string): Promise<BlogPost> {
  const filePath = path.join(BLOG_DIRECTORY, filename);
  const fileContents = await fs.readFile(filePath, "utf8");
  const normalizedFileName = filename.replace(/\.md$/i, "");
  const slug = slugify(normalizedFileName);

  if (!slug) {
    throw new Error(`Blog filename "${filename}" does not produce a valid slug.`);
  }

  const { frontmatter, body } = parseFrontmatter(fileContents, filename);
  const title = getRequiredFrontmatterValue(frontmatter, "title", filename);
  const description = getRequiredFrontmatterValue(frontmatter, "description", filename);
  const publishedAt = normalizeDateString(
    getRequiredFrontmatterValue(frontmatter, "publishedAt", filename),
    "publishedAt",
    filename,
  );
  const updatedAt = frontmatter.updatedAt
    ? normalizeDateString(frontmatter.updatedAt, "updatedAt", filename)
    : undefined;
  const author = frontmatter.author || DEFAULT_AUTHOR;
  const tags = parseTags(frontmatter.tags);
  const featured = parseBoolean(frontmatter.featured);
  const draft = parseBoolean(frontmatter.draft);

  if (!body.trim()) {
    throw new Error(`Blog post "${filename}" must include body content after the frontmatter.`);
  }

  return {
    slug,
    title,
    description,
    publishedAt,
    updatedAt,
    author,
    tags,
    featured,
    draft,
    readingMinutes: calculateReadingTime(body),
    body,
    content: parseMarkdownBlocks(body),
  };
}

function parseFrontmatter(fileContents: string, filename: string): {
  frontmatter: FrontmatterMap;
  body: string;
} {
  const normalizedContents = normalizeLineEndings(fileContents).trim();
  const match = normalizedContents.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);

  if (!match) {
    throw new Error(
      `Blog post "${filename}" is missing frontmatter. Start the file with --- and include metadata fields.`,
    );
  }

  const [, rawFrontmatter, rawBody] = match;
  const frontmatter: FrontmatterMap = {};

  for (const line of rawFrontmatter.split("\n")) {
    const trimmedLine = line.trim();

    if (!trimmedLine) {
      continue;
    }

    const separatorIndex = trimmedLine.indexOf(":");
    if (separatorIndex === -1) {
      throw new Error(`Frontmatter line "${trimmedLine}" in "${filename}" must use key: value syntax.`);
    }

    const key = trimmedLine.slice(0, separatorIndex).trim();
    const value = trimmedLine.slice(separatorIndex + 1).trim();

    if (!key) {
      throw new Error(`Frontmatter line "${trimmedLine}" in "${filename}" is missing a key.`);
    }

    frontmatter[key] = stripOptionalQuotes(value);
  }

  return {
    frontmatter,
    body: rawBody.trim(),
  };
}

function parseMarkdownBlocks(markdown: string): BlogBlock[] {
  const lines = normalizeLineEndings(markdown).split("\n");
  const blocks: BlogBlock[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    const trimmedLine = line.trim();

    if (!trimmedLine || trimmedLine === "---") {
      index += 1;
      continue;
    }

    if (trimmedLine.startsWith("```")) {
      const language = trimmedLine.slice(3).trim();
      const codeLines: string[] = [];
      index += 1;

      while (index < lines.length && !lines[index].trim().startsWith("```")) {
        codeLines.push(lines[index]);
        index += 1;
      }

      if (index >= lines.length) {
        throw new Error("Code block is missing a closing ``` fence.");
      }

      blocks.push({
        type: "code",
        language,
        code: codeLines.join("\n").trimEnd(),
      });
      index += 1;
      continue;
    }

    const headingMatch = trimmedLine.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const [, hashes, text] = headingMatch;
      blocks.push({
        type: "heading",
        level: hashes.length === 1 ? 2 : (Math.min(3, hashes.length) as 2 | 3),
        text: text.trim(),
      });
      index += 1;
      continue;
    }

    if (trimmedLine.startsWith(">")) {
      const quoteLines: string[] = [];

      while (index < lines.length && lines[index].trim().startsWith(">")) {
        quoteLines.push(lines[index].trim().replace(/^>\s?/, ""));
        index += 1;
      }

      blocks.push({
        type: "quote",
        text: quoteLines.join(" ").trim(),
      });
      continue;
    }

    if (isOrderedListLine(trimmedLine) || isUnorderedListLine(trimmedLine)) {
      const ordered = isOrderedListLine(trimmedLine);
      const { items, nextIndex } = consumeList(lines, index, ordered);

      blocks.push({
        type: "list",
        ordered,
        items,
      });
      index = nextIndex;
      continue;
    }

    const paragraphLines: string[] = [];

    while (index < lines.length) {
      const currentLine = lines[index];
      const currentTrimmedLine = currentLine.trim();

      if (
        !currentTrimmedLine ||
        currentTrimmedLine === "---" ||
        currentTrimmedLine.startsWith("```") ||
        currentTrimmedLine.startsWith(">") ||
        /^(#{1,3})\s+/.test(currentTrimmedLine) ||
        isOrderedListLine(currentTrimmedLine) ||
        isUnorderedListLine(currentTrimmedLine)
      ) {
        break;
      }

      paragraphLines.push(currentTrimmedLine);
      index += 1;
    }

    if (paragraphLines.length > 0) {
      blocks.push({
        type: "paragraph",
        text: paragraphLines.join(" "),
      });
      continue;
    }

    index += 1;
  }

  return blocks;
}

function consumeList(
  lines: string[],
  startIndex: number,
  ordered: boolean,
): {
  items: string[];
  nextIndex: number;
} {
  const items: string[] = [];
  let currentItem = "";
  let index = startIndex;

  while (index < lines.length) {
    const line = lines[index];
    const trimmedLine = line.trimEnd();
    const itemMatch = ordered
      ? trimmedLine.match(/^\s*\d+\.\s+(.+)$/)
      : trimmedLine.match(/^\s*[-*]\s+(.+)$/);

    if (itemMatch) {
      if (currentItem) {
        items.push(currentItem.trim());
      }

      currentItem = itemMatch[1].trim();
      index += 1;
      continue;
    }

    if (!trimmedLine.trim()) {
      break;
    }

    if (/^\s{2,}\S/.test(line) && currentItem) {
      currentItem = `${currentItem} ${trimmedLine.trim()}`;
      index += 1;
      continue;
    }

    break;
  }

  if (currentItem) {
    items.push(currentItem.trim());
  }

  return {
    items,
    nextIndex: index,
  };
}

function calculateReadingTime(markdown: string): number {
  const plainText = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\[(.*?)\]\((.*?)\)/g, "$1")
    .replace(/[`*_>#-]/g, " ");
  const words = plainText.match(/\b[\w'-]+\b/g)?.length ?? 0;
  return Math.max(1, Math.ceil(words / 220));
}

function getRequiredFrontmatterValue(
  frontmatter: FrontmatterMap,
  key: string,
  filename: string,
): string {
  const value = frontmatter[key];

  if (!value) {
    throw new Error(`Blog post "${filename}" is missing required frontmatter field "${key}".`);
  }

  return value;
}

function normalizeDateString(value: string, key: string, filename: string): string {
  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Blog post "${filename}" has an invalid ${key} value: "${value}".`);
  }

  return parsed.toISOString();
}

function parseTags(value?: string): string[] {
  if (!value) {
    return [];
  }

  return value
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

function parseBoolean(value?: string): boolean {
  if (!value) {
    return false;
  }

  return ["true", "1", "yes"].includes(value.trim().toLowerCase());
}

function stripOptionalQuotes(value: string): string {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1);
  }

  return value;
}

function normalizeLineEndings(value: string): string {
  return value.replace(/\r\n?/g, "\n");
}

function shouldIncludePost(post: BlogPost): boolean {
  return BLOG_SHOWS_DRAFTS || !post.draft;
}

function toBlogPostSummary(post: BlogPost): BlogPostSummary {
  return {
    slug: post.slug,
    title: post.title,
    description: post.description,
    publishedAt: post.publishedAt,
    updatedAt: post.updatedAt,
    author: post.author,
    tags: post.tags,
    featured: post.featured,
    draft: post.draft,
    readingMinutes: post.readingMinutes,
  };
}

function isOrderedListLine(line: string): boolean {
  return /^\d+\.\s+/.test(line);
}

function isUnorderedListLine(line: string): boolean {
  return /^[-*]\s+/.test(line);
}
