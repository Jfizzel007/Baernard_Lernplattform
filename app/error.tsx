"use client";

import { useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { RefreshCw, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";

/**
 * Route-level error boundary. Catches anything thrown by a page or its server
 * components. The root layout still renders above this, so the nav stays
 * available and the user can hop to another section instead of being stuck.
 */
export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useT();

  useEffect(() => {
    // Surface for local debugging; replace with Sentry / logflare in production.
    console.error("[RouteError]", error);
  }, [error]);

  return (
    <div className="grid min-h-[60vh] place-items-center">
      <div className="max-w-md rounded-2xl border bg-card p-6 text-center shadow-sm">
        {/* Confused bear — softens the "something exploded" moment. */}
        <div className="relative mx-auto h-28 w-28">
          <Image
            src="/mascot/bear-confused.png"
            alt=""
            fill
            sizes="112px"
            className="object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.18)]"
          />
        </div>
        <h1 className="mt-4 text-lg font-semibold">{t.errors.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t.errors.body}</p>
        {/* Raw error.message can leak internal details (Prisma row counts,
            Supabase project IDs, file paths) to anyone who triggers an
            error. Show it only in dev; production users get the friendly
            copy above plus the digest for support to look up. */}
        {process.env.NODE_ENV !== "production" && error.message && (
          <p className="mt-3 rounded-md bg-muted/50 px-3 py-2 text-left font-mono text-[11px] text-muted-foreground">
            {error.message}
          </p>
        )}
        {error.digest && (
          <p className="mt-2 font-mono text-[10px] text-muted-foreground/70">
            #{error.digest}
          </p>
        )}
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Button onClick={() => reset()} size="sm">
            <RefreshCw className="h-3.5 w-3.5" />
            {t.errors.retry}
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/">
              <Home className="h-3.5 w-3.5" />
              {t.errors.home}
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
