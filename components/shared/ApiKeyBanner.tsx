"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface Status {
  anthropic: boolean;
  openai: boolean;
}

interface Props {
  /** Which keys this page actually needs. */
  needs: Array<"anthropic" | "openai">;
  /** Optional class for outer wrapper. */
  className?: string;
}

export function ApiKeyBanner({ needs, className }: Props) {
  const t = useT();
  const [status, setStatus] = useState<Status | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then((s) => setStatus(s as Status))
      .catch(() => setStatus({ anthropic: true, openai: true }));
  }, []);

  if (!status || dismissed) return null;
  const missing = needs.filter((n) => !status[n]);
  if (missing.length === 0) return null;

  return (
    <div
      className={cn(
        "rounded-lg border border-amber-400/40 bg-amber-500/10 p-3 text-sm",
        className
      )}
    >
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <div className="flex-1 space-y-1">
          <div className="font-semibold text-amber-900 dark:text-amber-200">
            {t.apiKey.missingTitle}
          </div>
          <p className="text-xs text-amber-900/80 dark:text-amber-200/80">
            {missing.includes("anthropic") && missing.includes("openai")
              ? t.apiKey.missingBoth
              : missing.includes("anthropic")
                ? t.apiKey.missingAnthropic
                : t.apiKey.missingOpenai}
          </p>
          <p className="text-xs text-amber-900/80 dark:text-amber-200/80">
            {t.apiKey.howTo}
          </p>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="rounded p-0.5 text-amber-700 hover:bg-amber-500/20"
          aria-label="dismiss"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
