"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { Settings, LogOut, User as UserIcon, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/client";
import { useUserStore } from "@/lib/store";
import { CefrLevelSwitcher } from "./CefrLevelSwitcher";
import { ThemeSwitcher } from "./ThemeSwitcher";
import { LanguageSwitcher } from "./LanguageSwitcher";

interface NavLink {
  href: string;
  label: string;
}

export function Nav() {
  const pathname = usePathname();
  const t = useT();
  const [mobileOpen, setMobileOpen] = useState(false);

  const links: NavLink[] = [
    { href: "/conversation", label: t.nav.conversation },
    { href: "/vocabulary", label: t.nav.vocabulary },
    { href: "/audio", label: t.nav.audio },
    { href: "/lessons", label: t.nav.lessons },
    { href: "/reader", label: t.nav.reader },
    { href: "/progress", label: t.nav.progress },
  ];

  return (
    <>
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

        {/* Desktop nav links — hidden under md (we use a hamburger there) */}
        <nav className="hidden items-center gap-1 text-sm md:flex">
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

        {/* Desktop right-side controls */}
        <div className="ml-auto hidden items-center gap-2 md:flex">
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

        {/* Mobile hamburger — opens the drawer */}
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="ml-auto inline-flex items-center justify-center rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground md:hidden"
          aria-label="Menü öffnen"
        >
          <Menu className="h-5 w-5" />
        </button>
        </div>
      </header>

      {/* Mobile drawer — rendered OUTSIDE the <header> on purpose. The
          header's backdrop-blur makes it a containing block for
          position:fixed descendants, which would clip the drawer to
          the header's rectangle. Sibling placement lets the drawer's
          fixed positioning bind to the viewport instead. */}
      {mobileOpen && (
        <MobileDrawer
          links={links}
          pathname={pathname}
          onClose={() => setMobileOpen(false)}
        />
      )}
    </>
  );
}

/**
 * Slide-out menu shown when the hamburger is tapped on viewports below md.
 * Holds everything the desktop right-side row holds — nav links + level /
 * language / theme switchers + Settings + sign-out — so the user never
 * has to leave the drawer to do something.
 */
function MobileDrawer({
  links,
  pathname,
  onClose,
}: {
  links: NavLink[];
  pathname: string;
  onClose: () => void;
}) {
  const t = useT();

  // ESC closes the drawer. Body-scroll lock prevents the page behind the
  // drawer from scrolling while it's open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true">
      {/* Backdrop */}
      <button
        type="button"
        onClick={onClose}
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        aria-label="Menü schließen"
      />
      {/* Panel */}
      <div className="absolute right-0 top-0 flex h-full w-72 max-w-[85vw] flex-col gap-4 overflow-y-auto border-l bg-background p-4 shadow-xl">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Navigation
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
            aria-label="Menü schließen"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex flex-col gap-1 text-sm">
          {links.map((l) => {
            const active = pathname === l.href || pathname.startsWith(l.href + "/");
            return (
              <Link
                key={l.href}
                href={l.href}
                onClick={onClose}
                className={cn(
                  "rounded-md px-3 py-2 transition-colors",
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

        <div className="border-t pt-4">
          <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {t.settings.title}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <LanguageSwitcher />
            <CefrLevelSwitcher />
            <ThemeSwitcher />
          </div>
          <Link
            href="/settings"
            onClick={onClose}
            className={cn(
              "mt-3 flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground",
              pathname === "/settings" && "bg-secondary text-foreground"
            )}
          >
            <Settings className="h-4 w-4" />
            {t.settings.title}
          </Link>
        </div>

        <div className="mt-auto border-t pt-4">
          <DrawerUserSection onClose={onClose} />
        </div>
      </div>
    </div>
  );
}

/**
 * Footer of the mobile drawer: shows the signed-in email + a sign-out
 * action. Mirrors the desktop UserMenu but laid out as a stacked card
 * instead of a tiny avatar dropdown — drawers have plenty of width.
 */
function DrawerUserSection({ onClose }: { onClose: () => void }) {
  const t = useT();
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setEmail(data.user?.email ?? null);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setEmail(session?.user?.email ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      useUserStore.getState().clearSensitiveCache();
      onClose();
      router.replace("/auth/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  if (!email) return null;
  return (
    <div className="space-y-2 text-sm">
      <div className="flex items-start gap-2 rounded-md bg-card/40 px-3 py-2">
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
        className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"
      >
        <LogOut className="h-4 w-4" />
        {signingOut ? t.userMenu.signingOut : t.userMenu.signOut}
      </button>
    </div>
  );
}

/**
 * Desktop avatar + dropdown. Same email/sign-out logic as the drawer,
 * just rendered as a tiny avatar that opens a popover. Closes on
 * outside-click.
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
      useUserStore.getState().clearSensitiveCache();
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
