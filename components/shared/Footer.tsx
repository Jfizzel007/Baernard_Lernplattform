"use client";

import Link from "next/link";
import { useT } from "@/lib/i18n";

/**
 * Minimal site footer — present on every page except the marketing
 * LandingPage (which already has its own richer footer). § 5 TMG/DDG
 * demands "ständig verfügbar" for the Impressum, so the legal links
 * appear everywhere the user can land, including auth and legal pages
 * themselves.
 */
export function Footer() {
  const t = useT();
  return (
    <footer className="mt-12 border-t">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          Bärnard · {new Date().getFullYear()}
        </Link>
        <div className="flex items-center gap-4">
          <Link href="/impressum" className="hover:text-foreground">
            {t.legal.impressum}
          </Link>
          <Link href="/datenschutz" className="hover:text-foreground">
            {t.legal.datenschutz}
          </Link>
        </div>
      </div>
    </footer>
  );
}
