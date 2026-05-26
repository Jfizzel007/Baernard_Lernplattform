"use client";

import Link from "next/link";
import Image from "next/image";
import {
  Sparkles,
  MessageSquare,
  BookOpen,
  Headphones,
  Glasses,
  Waves,
  KeyRound,
  Shield,
  Zap,
  ArrowRight,
  Globe,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ThemeSwitcher } from "@/components/shared/ThemeSwitcher";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";
import { useT } from "@/lib/i18n";

/**
 * Public landing page shown to unauthenticated visitors at `/`. Marketing
 * surface for the app: what is it, what makes it different, how to sign in.
 *
 * Stays simple — no carousel, no gimmicks. Hero + feature grid + BYOK
 * explainer + final CTA. Honest about the fact that users supply their own
 * API keys, since that's the load-bearing differentiator.
 */
export function LandingPage() {
  const t = useT();

  const features = [
    { icon: MessageSquare, title: t.landing.features.conversation.title, body: t.landing.features.conversation.body },
    { icon: BookOpen, title: t.landing.features.vocab.title, body: t.landing.features.vocab.body },
    { icon: Glasses, title: t.landing.features.reader.title, body: t.landing.features.reader.body },
    { icon: Headphones, title: t.landing.features.audio.title, body: t.landing.features.audio.body },
    { icon: Waves, title: t.landing.features.speaking.title, body: t.landing.features.speaking.body },
    { icon: Sparkles, title: t.landing.features.lessons.title, body: t.landing.features.lessons.body },
  ];

  return (
    <div className="min-h-screen">
      {/* Slim top bar — logo + theme/lang switches + login button */}
      <header className="sticky top-0 z-40 w-full border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
          <Link href="/" className="flex items-center gap-2 text-base font-semibold">
            <span className="inline-flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-border/40 bg-card shadow-sm">
              <Image
                src="/mascot/bear-logo.png"
                alt=""
                width={72}
                height={72}
                className="h-full w-full object-cover"
                priority
              />
            </span>
            <span className="brand-gradient">Bärnard</span>
          </Link>
          <div className="ml-auto flex items-center gap-2">
            {/* Language + theme switchers are nice-to-have but eat width
                Mobile users can change both from inside the app once
                signed in (or via the footer on landing). Hide below sm. */}
            <div className="hidden items-center gap-2 sm:flex">
              <LanguageSwitcher />
              <ThemeSwitcher />
            </div>
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link href="/auth/login">{t.landing.nav.signIn}</Link>
            </Button>
            <Button asChild size="sm" className="btn-glow">
              <Link href="/auth/signup">
                {t.landing.nav.signUp}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 opacity-80"
          style={{
            background:
              "radial-gradient(900px 500px at 20% 0%, hsl(var(--grad-from) / 0.35), transparent 60%), radial-gradient(900px 500px at 80% 100%, hsl(var(--grad-to) / 0.30), transparent 60%)",
          }}
        />
        <div className="mx-auto max-w-6xl px-4 py-16 sm:py-24">
          <div className="grid items-center gap-10 lg:grid-cols-[1fr_360px]">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/5 px-3 py-1 text-xs font-medium uppercase tracking-wider text-primary">
                <Sparkles className="h-3.5 w-3.5" />
                {t.landing.hero.badge}
              </div>
              <h1 className="mt-5 max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
                {t.landing.hero.headlineLead}{" "}
                <span className="brand-gradient">{t.landing.hero.headlineHighlight}</span>{" "}
                {t.landing.hero.headlineTrail}
              </h1>
              <p className="mt-5 max-w-2xl text-base text-muted-foreground sm:text-lg">
                {t.landing.hero.subline}
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Button asChild size="lg" className="btn-glow">
                  <Link href="/auth/signup">
                    {t.landing.hero.ctaPrimary}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link href="/auth/login">{t.landing.hero.ctaSecondary}</Link>
                </Button>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">{t.landing.hero.legal}</p>
            </div>
            {/* Hero mascot — shown on lg+ only. The PNG has a transparent
                background, so the bear floats directly on the hero gradient. */}
            <div className="hidden lg:block">
              <div className="relative mx-auto aspect-square w-full max-w-[360px]">
                <Image
                  src="/mascot/bear-thumbs-up.png"
                  alt=""
                  fill
                  sizes="360px"
                  className="object-contain drop-shadow-[0_8px_24px_rgba(0,0,0,0.25)]"
                  priority
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature grid */}
      <section className="border-b">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:py-20">
          <div className="mb-10 max-w-2xl">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {t.landing.features.headline}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground sm:text-base">
              {t.landing.features.subline}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <Card key={f.title} className="neon-card bg-card/60">
                <CardContent className="space-y-2 p-5">
                  <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg brand-gradient-bg text-white shadow-sm">
                    <f.icon className="h-4 w-4" />
                  </div>
                  <h3 className="text-base font-semibold">{f.title}</h3>
                  <p className="text-sm text-muted-foreground">{f.body}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* BYOK explainer */}
      <section className="border-b bg-card/30">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:py-20 lg:grid-cols-[1fr_2fr]">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/5 px-3 py-1 text-xs font-medium uppercase tracking-wider text-primary">
              <KeyRound className="h-3.5 w-3.5" />
              {t.landing.byok.badge}
            </div>
            <h2 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">
              {t.landing.byok.headline}
            </h2>
            <p className="mt-3 text-sm text-muted-foreground sm:text-base">
              {t.landing.byok.body}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <ByokCard icon={Shield} title={t.landing.byok.point1.title} body={t.landing.byok.point1.body} />
            <ByokCard icon={Zap} title={t.landing.byok.point2.title} body={t.landing.byok.point2.body} />
            <ByokCard icon={Globe} title={t.landing.byok.point3.title} body={t.landing.byok.point3.body} />
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section>
        <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:py-20">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {t.landing.finalCta.headline}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground sm:text-base">
            {t.landing.finalCta.body}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg" className="btn-glow">
              <Link href="/auth/signup">
                {t.landing.finalCta.button}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span>Bärnard · {new Date().getFullYear()}</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/impressum" className="hover:text-foreground">
              {t.legal.impressum}
            </Link>
            <Link href="/datenschutz" className="hover:text-foreground">
              {t.legal.datenschutz}
            </Link>
            <Link href="/auth/login" className="hover:text-foreground">
              {t.landing.nav.signIn}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function ByokCard({
  icon: Icon,
  title,
  body,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  body: string;
}) {
  return (
    <Card className="neon-card bg-card/60">
      <CardContent className="space-y-2 p-4">
        <Icon className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-semibold">{title}</h3>
        <p className="text-xs text-muted-foreground">{body}</p>
      </CardContent>
    </Card>
  );
}
