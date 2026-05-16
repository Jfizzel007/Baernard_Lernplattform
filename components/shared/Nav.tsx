"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sparkles, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n";
import { CefrLevelSwitcher } from "./CefrLevelSwitcher";
import { ThemeSwitcher } from "./ThemeSwitcher";
import { LanguageSwitcher } from "./LanguageSwitcher";

export function Nav() {
  const pathname = usePathname();
  const t = useT();
  const links = [
    { href: "/conversation", label: t.nav.conversation },
    { href: "/vocabulary", label: t.nav.vocabulary },
    { href: "/audio", label: t.nav.audio },
    { href: "/lessons", label: t.nav.lessons },
    { href: "/reader", label: t.nav.reader },
    { href: "/progress", label: t.nav.progress },
  ];
  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
        <Link
          href="/"
          className="flex items-center gap-2 text-base font-semibold tracking-tight"
        >
          <Sparkles className="h-5 w-5 text-primary" />
          <span className="brand-gradient">FluentPath</span>
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          {links.map((l) => {
            const active = pathname === l.href || pathname.startsWith(l.href + "/");
            return (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "rounded-md px-3 py-1.5 transition-colors",
                  active
                    ? "bg-secondary text-secondary-foreground"
                    : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                )}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <LanguageSwitcher />
          <CefrLevelSwitcher />
          <ThemeSwitcher />
          <Link
            href="/settings"
            className={cn(
              "rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground",
              pathname === "/settings" && "bg-secondary text-foreground"
            )}
            aria-label={t.settings.title}
          >
            <Settings className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </header>
  );
}
