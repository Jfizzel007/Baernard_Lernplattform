"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { Settings, LogOut, User as UserIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/client";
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
          <span className="inline-flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border border-border/40 bg-card shadow-sm">
            <Image
              src="/mascot/bear-logo.png"
              alt=""
              width={64}
              height={64}
              className="h-full w-full object-cover"
              priority
            />
          </span>
          <span className="brand-gradient">Bärnard</span>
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
          <UserMenu />
        </div>
      </div>
    </header>
  );
}

/**
 * Avatar + dropdown with the signed-in user's email and a "Sign out"
 * action. Closes on outside-click. Phase-1 didn't have any way to log
 * out short of clearing cookies — this fills that gap.
 */
function UserMenu() {
  const t = useT();
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setEmail(data.user?.email ?? null);
    });
    // Keep the indicator in sync if the user logs out in another tab.
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setEmail(session?.user?.email ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  const signOut = async () => {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.replace("/auth/login");
      router.refresh();
    } finally {
      setSigningOut(false);
      setOpen(false);
    }
  };

  if (!email) return null;
  const initials = email.slice(0, 2).toUpperCase();

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="grid h-7 w-7 place-items-center rounded-full border border-input bg-background text-[10px] font-semibold uppercase text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        aria-label={t.userMenu.openLabel}
      >
        {initials}
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-1.5 w-56 rounded-lg border border-border bg-background p-1 text-sm shadow-md"
        >
          <div className="flex items-start gap-2 rounded-md px-2 py-2">
            <UserIcon className="mt-0.5 h-3.5 w-3.5 text-muted-foreground" />
            <div className="min-w-0 flex-1">
              <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
                {t.userMenu.signedInAs}
              </div>
              <div className="truncate text-xs font-medium">{email}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={signOut}
            disabled={signingOut}
            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            {signingOut ? t.userMenu.signingOut : t.userMenu.signOut}
          </button>
        </div>
      )}
    </div>
  );
}
