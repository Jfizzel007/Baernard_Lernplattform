"use client";

import Link from "next/link";
import Image from "next/image";
import { Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";

/**
 * 404 page. Next.js renders this for any unmatched route. The angry-bear
 * mascot is intentionally a tone-shift from the empathetic confused bear
 * on the 500-error page — "wrong URL" is the user's miss, not ours, and
 * leaning into a tiny gag keeps the dead-end from feeling like a wall.
 */
export default function NotFound() {
  const t = useT();
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <div className="max-w-md rounded-2xl border bg-card p-6 text-center shadow-sm">
        <div className="relative mx-auto h-32 w-32">
          <Image
            src="/mascot/bear-angry.png"
            alt=""
            fill
            sizes="128px"
            className="object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.18)]"
            priority
          />
        </div>
        <h1 className="mt-4 text-xl font-semibold">{t.notFound.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t.notFound.body}</p>
        <div className="mt-5 flex justify-center">
          <Button asChild size="sm">
            <Link href="/">
              <Home className="h-3.5 w-3.5" />
              {t.notFound.home}
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
