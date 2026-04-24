export const TEMPLATE_PREVIEW_STORAGE_PREFIX = "orm_email_preview_";

export function toTemplatePreviewStorageKey(previewId: string) {
  return `${TEMPLATE_PREVIEW_STORAGE_PREFIX}${previewId}`;
}
