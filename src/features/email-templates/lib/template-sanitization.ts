import { sanitizeUserText, toSafeUrl } from "@/lib/security/input-sanitization";

export const TEMPLATE_INPUT_LIMITS = {
  bodyText: 4000,
  shortText: 180,
  imageAlt: 240,
  url: 2048,
  footerCompanyName: 140,
  footerAddress: 220,
} as const;

export function sanitizeTemplateText(value: string, maxLength: number = TEMPLATE_INPUT_LIMITS.bodyText): string {
  return sanitizeUserText(value, maxLength);
}

export function sanitizeTemplateUrlInput(value: string): string {
  return sanitizeUserText(value, TEMPLATE_INPUT_LIMITS.url);
}

export function toSafeTemplateHref(value: string, allowTemplateToken = true): string {
  return toSafeUrl(value, {
    allowTemplateToken,
    allowedProtocols: new Set(["http:", "https:", "mailto:", "tel:"]),
    maxLength: TEMPLATE_INPUT_LIMITS.url,
  });
}
