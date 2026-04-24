"use client";

import { useEffect, useState } from "react";
import styles from "./email-template-preview.module.css";
import { toTemplatePreviewStorageKey } from "../template-preview-storage";
import { appLogger } from "@/lib/monitoring/logger";

interface EmailTemplatePreviewClientProps {
  previewId: string;
}

export function EmailTemplatePreviewClient({ previewId }: EmailTemplatePreviewClientProps) {
  const [templateHtml, setTemplateHtml] = useState<string | null>(null);

  useEffect(() => {
    const storageKey = toTemplatePreviewStorageKey(previewId);
    const storedTemplate = window.localStorage.getItem(storageKey);
    // Reading localStorage must happen after mount to avoid hydration mismatch.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTemplateHtml(storedTemplate);
    if (!storedTemplate) {
      appLogger.warn("email_template_preview_payload_missing", { previewId });
    }
  }, [previewId]);

  return (
    <main className={styles.root}>
      <div className={styles.shell}>
        <section className={styles.panel}>
          <div className={styles.header}>
            <div>
              <h1 className={styles.title}>Preview Email</h1>
              <p className={styles.subtitle}>Generated from your current `/dashboard/templates` builder content.</p>
            </div>
            <div className={styles.actions}>
              <button type="button" className={styles.actionButton} onClick={() => window.location.reload()}>
                Refresh Preview
              </button>
            </div>
          </div>
        </section>

        <section className={styles.panel}>
          {templateHtml ? (
            <div className={styles.frameWrap}>
              <iframe
                title="Generated email preview"
                srcDoc={templateHtml}
                className={styles.frame}
                sandbox="allow-popups allow-popups-to-escape-sandbox"
                referrerPolicy="no-referrer"
              />
            </div>
          ) : (
            <p className={styles.notice}>
              <span className={styles.noticeStrong}>No preview payload found.</span> Open a fresh preview tab from
              `/dashboard/templates` using the `Preview Email` button.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
