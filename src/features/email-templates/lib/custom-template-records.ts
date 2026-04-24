import type { EmailTemplatePreset } from "@/lib/email-template-presets";
import { sanitizeTemplateText } from "./template-sanitization";

export const MAX_CUSTOM_TEMPLATE_NAME_LENGTH = 20;

interface PersistedEmailTemplateSnapshot {
  id: string;
  name: string;
  blocks: unknown;
  footerRegion: unknown;
}

function hasFooterRegionShape(value: unknown): value is EmailTemplatePreset["footerRegion"] {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.companyName === "string" &&
    typeof candidate.companyAddress === "string" &&
    typeof candidate.websiteUrl === "string" &&
    typeof candidate.unsubscribeUrl === "string"
  );
}

function normalizeTemplateName(name: string) {
  return sanitizeTemplateText(name, MAX_CUSTOM_TEMPLATE_NAME_LENGTH).trim();
}

export function sanitizeCustomTemplateName(value: string) {
  return sanitizeTemplateText(value, MAX_CUSTOM_TEMPLATE_NAME_LENGTH);
}

export function normalizePersistedEmailTemplate(
  template: PersistedEmailTemplateSnapshot,
): EmailTemplatePreset | null {
  const normalizedName = normalizeTemplateName(template.name);
  if (!normalizedName || !Array.isArray(template.blocks) || !hasFooterRegionShape(template.footerRegion)) {
    return null;
  }

  return {
    id: template.id,
    name: normalizedName,
    blocks: template.blocks as EmailTemplatePreset["blocks"],
    footerRegion: template.footerRegion,
  };
}
