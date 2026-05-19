"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { X, KeyRound } from "lucide-react";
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

/**
 * Renders an amber dismissible banner above a page when the signed-in user
 * is missing an API key the page needs. Hits /api/user/keys/status so it
 * reflects what the user has actually saved — strict BYOK, not env vars.
 */
export function ApiKeyBanner({ needs, className }: Props) {
  const t = useT();
  const [status, setStatus] = useState<Status | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    fetch("/api/user/keys/status")
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => setStatus(s ? { anthropic: !!s.anthropic, openai: !!s.openai } : null))
      .catch(() => setStatus(null));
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
      <div className="flex items-start gap-3">
        {/* Worried bear — soft warning, not alarming. */}
        <div className="relative h-12 w-12 shrink-0">
          <Image
            src="/mascot/bear-worried.png"
            alt=""
            fill
            sizes="48px"
            className="object-contain"
          />
        </div>
        <div className="flex-1 space-y-1.5">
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
          <Link
            href="/settings#keys"
            className="inline-flex items-center gap-1 rounded-md bg-amber-500/20 px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-500/30 dark:text-amber-100"
          >
            <KeyRound className="h-3 w-3" />
            {t.apiKey.cta}
          </Link>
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
