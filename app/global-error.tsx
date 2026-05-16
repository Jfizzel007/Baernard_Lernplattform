"use client";

import { useEffect } from "react";

/**
 * Last-resort error boundary. Fires when the root layout itself crashes, so
 * we cannot rely on the Nav / Toast / i18n providers above. Keeps copy
 * deliberately bilingual and self-contained.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[GlobalError]", error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          fontFamily: "system-ui, sans-serif",
          minHeight: "100vh",
          margin: 0,
          display: "grid",
          placeItems: "center",
          background: "#0b0d12",
          color: "#e5e7eb",
          padding: "24px",
        }}
      >
        <div
          style={{
            maxWidth: 480,
            background: "#11141b",
            border: "1px solid #1f2430",
            borderRadius: 16,
            padding: 24,
            textAlign: "center",
          }}
        >
          <h1 style={{ fontSize: 20, margin: "0 0 8px" }}>
            Etwas ist schiefgelaufen / Something went wrong
          </h1>
          <p style={{ fontSize: 14, color: "#9ca3af", margin: "0 0 16px" }}>
            Die App ist abgestürzt. Lade die Seite neu, um es erneut zu versuchen.
            <br />
            The app crashed. Reload the page to try again.
          </p>
          {error.message && (
            <pre
              style={{
                fontSize: 11,
                background: "#0b0d12",
                color: "#9ca3af",
                padding: "8px 12px",
                borderRadius: 8,
                textAlign: "left",
                overflowX: "auto",
                margin: "0 0 16px",
              }}
            >
              {error.message}
            </pre>
          )}
          <button
            onClick={() => reset()}
            style={{
              padding: "8px 16px",
              borderRadius: 8,
              border: "none",
              background: "#6366f1",
              color: "white",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Neu laden / Reload
          </button>
        </div>
      </body>
    </html>
  );
}
