const NON_ALPHANUMERIC = /[^a-z0-9]+/g;
const LEADING_OR_TRAILING_DASH = /(^-+|-+$)/g;

export function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(NON_ALPHANUMERIC, "-")
    .replace(LEADING_OR_TRAILING_DASH, "");
}
