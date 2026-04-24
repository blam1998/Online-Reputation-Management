const TEMPLATE_TOKEN_PATTERN = /^\{\{\s*[a-zA-Z0-9_]+\s*\}\}$/;
const CONTROL_CHARACTERS_PATTERN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

const DEFAULT_ALLOWED_PROTOCOLS = new Set(["http:", "https:", "mailto:", "tel:"]);

export interface SafeUrlOptions {
  allowTemplateToken?: boolean;
  allowRelativePath?: boolean;
  allowedProtocols?: ReadonlySet<string>;
  maxLength?: number;
}

export function sanitizeUserText(value: string, maxLength: number): string {
  return value.replace(CONTROL_CHARACTERS_PATTERN, "").slice(0, maxLength);
}

export function isTemplateToken(value: string): boolean {
  return TEMPLATE_TOKEN_PATTERN.test(value.trim());
}

export function toSafeUrl(value: string, options: SafeUrlOptions = {}): string {
  const maxLength = options.maxLength ?? 2048;
  const cleaned = sanitizeUserText(value, maxLength).trim();
  if (!cleaned) {
    return "";
  }

  const allowTemplateToken = options.allowTemplateToken ?? true;
  if (allowTemplateToken && isTemplateToken(cleaned)) {
    return cleaned;
  }

  if (options.allowRelativePath && cleaned.startsWith("/")) {
    return cleaned;
  }

  const normalized = cleaned.startsWith("www.") ? `https://${cleaned}` : cleaned;

  try {
    const parsed = new URL(normalized);
    const allowedProtocols = options.allowedProtocols ?? DEFAULT_ALLOWED_PROTOCOLS;
    if (!allowedProtocols.has(parsed.protocol.toLowerCase())) {
      return "";
    }
    return normalized;
  } catch {
    return "";
  }
}

export function toSafeEmail(value: string, maxLength = 320): string {
  const cleaned = sanitizeUserText(value, maxLength).trim().toLowerCase();
  const simpleEmailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return simpleEmailPattern.test(cleaned) ? cleaned : "";
}
