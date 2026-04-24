import { sanitizeUserText, toSafeEmail, toSafeUrl } from "@/lib/security/input-sanitization";

export interface RequestReviewDraft {
  templateId: string;
  companyName: string;
  customerName: string;
  customerEmail: string;
  employeeName: string;
  reviewLink: string;
  internalNotes: string;
}

export interface RequestReviewNormalized {
  templateId: string;
  companyName: string;
  customerName: string;
  customerEmail: string;
  employeeName: string;
  reviewLink: string;
  internalNotes: string;
}

export interface RequestReviewValidationResult {
  isValid: boolean;
  errors: Partial<Record<keyof RequestReviewDraft, string>>;
  normalized: RequestReviewNormalized;
}

export const REQUEST_REVIEW_INPUT_LIMITS = {
  templateId: 80,
  companyName: 120,
  customerName: 120,
  customerEmail: 320,
  employeeName: 120,
  reviewLink: 2048,
  internalNotes: 800,
} as const;

const REVIEW_LINK_PROTOCOLS = new Set(["http:", "https:"]);

export function validateRequestReviewDraft(
  draft: RequestReviewDraft,
  allowedTemplateIds: ReadonlySet<string>,
): RequestReviewValidationResult {
  const normalized: RequestReviewNormalized = {
    templateId: sanitizeUserText(draft.templateId, REQUEST_REVIEW_INPUT_LIMITS.templateId).trim(),
    companyName: sanitizeUserText(draft.companyName, REQUEST_REVIEW_INPUT_LIMITS.companyName).trim(),
    customerName: sanitizeUserText(draft.customerName, REQUEST_REVIEW_INPUT_LIMITS.customerName).trim(),
    customerEmail: sanitizeUserText(draft.customerEmail, REQUEST_REVIEW_INPUT_LIMITS.customerEmail),
    employeeName: sanitizeUserText(draft.employeeName, REQUEST_REVIEW_INPUT_LIMITS.employeeName).trim(),
    reviewLink: sanitizeUserText(draft.reviewLink, REQUEST_REVIEW_INPUT_LIMITS.reviewLink),
    internalNotes: sanitizeUserText(draft.internalNotes, REQUEST_REVIEW_INPUT_LIMITS.internalNotes).trim(),
  };

  const errors: Partial<Record<keyof RequestReviewDraft, string>> = {};

  if (!allowedTemplateIds.has(normalized.templateId)) {
    errors.templateId = "Please choose a valid template.";
  }

  const safeEmail = toSafeEmail(normalized.customerEmail, REQUEST_REVIEW_INPUT_LIMITS.customerEmail);
  if (!safeEmail) {
    errors.customerEmail = "Enter a valid customer email address.";
  } else {
    normalized.customerEmail = safeEmail;
  }

  const safeReviewLink = toSafeUrl(normalized.reviewLink, {
    allowTemplateToken: true,
    allowedProtocols: REVIEW_LINK_PROTOCOLS,
    maxLength: REQUEST_REVIEW_INPUT_LIMITS.reviewLink,
  });
  if (!safeReviewLink) {
    errors.reviewLink = "Use a valid http/https review link or a dynamic token.";
  } else {
    normalized.reviewLink = safeReviewLink;
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    normalized,
  };
}
