"use client";

import { useEffect } from "react";
import { appLogger } from "@/lib/monitoring/logger";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    appLogger.error("global_error_boundary_triggered", {
      message: error.message,
      digest: error.digest,
      stack: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
  }, [error]);

  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "Arial, sans-serif", background: "#f4f7fb" }}>
        <main
          style={{
            minHeight: "100vh",
            display: "grid",
            placeItems: "center",
            padding: "24px",
          }}
        >
          <div
            style={{
              maxWidth: "560px",
              width: "100%",
              background: "#ffffff",
              border: "1px solid #d9e0ea",
              borderRadius: "12px",
              padding: "18px",
            }}
          >
            <h1 style={{ margin: "0 0 8px", fontSize: "1.2rem", color: "#101928" }}>Something went wrong</h1>
            <p style={{ margin: "0 0 14px", color: "#3d4a5d", lineHeight: 1.5 }}>
              The error was captured for monitoring. Try again, and if it keeps happening we can inspect the logs.
            </p>
            <button
              type="button"
              onClick={() => {
                appLogger.info("global_error_reset_clicked");
                reset();
              }}
              style={{
                border: "1px solid #3c66ff",
                background: "#3c66ff",
                color: "#ffffff",
                borderRadius: "8px",
                padding: "8px 12px",
                cursor: "pointer",
                fontWeight: 700,
              }}
            >
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
