import { withAuth } from "@workos-inc/authkit-nextjs";
import { redirect } from "next/navigation";
import { EmailTemplatePreviewClient } from "./email-template-preview-client";

type PreviewSearchParams = Record<string, string | string[] | undefined>;

interface PreviewPageProps {
  searchParams?: Promise<PreviewSearchParams> | PreviewSearchParams;
}

const PREVIEW_ID_PATTERN = /^[A-Za-z0-9_-]{1,80}$/;

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function isSafePreviewId(value: string) {
  return PREVIEW_ID_PATTERN.test(value);
}

export default async function EmailTemplatePreviewPage({ searchParams }: PreviewPageProps) {
  await withAuth({ ensureSignedIn: true });

  const query = await Promise.resolve(searchParams ?? {});
  const previewId = firstValue(query.preview);

  if (!previewId || !isSafePreviewId(previewId)) {
    redirect("/dashboard/templates");
  }

  return <EmailTemplatePreviewClient previewId={previewId} />;
}
