# Blog Authoring

Add new posts by creating a new `.md` file in this folder.

## Recommended workflow

1. Copy `_template.md`
2. Rename it to the URL slug you want, for example `my-new-post.md`
3. Update the frontmatter at the top of the file
4. Write the article body in markdown

## Frontmatter fields

- `title`: required
- `description`: required, used on the blog index and page metadata
- `publishedAt`: required, use a parseable date like `2026-04-23`
- `author`: optional, defaults to `Corgi Reviews Team`
- `tags`: optional, comma-separated list
- `featured`: optional, `true` or `false`
- `draft`: optional, `true` or `false`

## Supported markdown

The renderer supports a simple, durable subset:

- headings with `#`, `##`, or `###`
- paragraphs
- ordered and unordered lists
- blockquotes with `>`
- fenced code blocks with triple backticks
- inline links like `[label](/blog)`
- inline code with backticks
- bold text with `**bold**`

## Publishing behavior

- Draft posts are visible in local development.
- Draft posts are hidden in production.
- Files starting with `_` are ignored, so `_template.md` will never publish.
