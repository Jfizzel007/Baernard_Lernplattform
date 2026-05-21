"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import {
  MessageSquare,
  Sparkles,
  BookOpen,
  BarChart3,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { WordOfDay } from "@/components/shared/WordOfDay";
import { DailyGoal } from "@/components/shared/DailyGoal";
import { MasteryStat } from "@/components/shared/MasteryStat";
import { MasteryRings } from "@/components/shared/MasteryRings";
import { WeaknessTop3 } from "@/components/shared/WeaknessTop3";
import { TodayPlan } from "@/components/shared/TodayPlan";
import { cn } from "@/lib/utils";

/**
 * Signed-in dashboard. Lives at `/` for authenticated users; the public
 * Landing page renders instead for unauthenticated visitors.
 */
export function HomeDashboard() {
  const t = useT();
  const [statsOpen, setStatsOpen] = useState(false);

  const features = [
    {
      href: "/conversation",
      icon: MessageSquare,
      title: t.home.features.conversationTitle,
      description: t.home.features.conversationDesc,
    },
    {
      href: "/vocabulary",
      icon: BookOpen,
      title: t.home.features.vocabularyTitle,
      description: t.home.features.vocabularyDesc,
    },
    {
      href: "/lessons",
      icon: Sparkles,
      title: t.home.features.lessonsTitle,
      description: t.home.features.lessonsDesc,
    },
    {
      href: "/progress",
      icon: BarChart3,
      title: t.home.features.progressTitle,
      description: t.home.features.progressDesc,
    },
  ];

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl border bg-card/40 p-6 sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 opacity-70"
          style={{
            background:
              "radial-gradient(700px 350px at 15% 10%, hsl(var(--grad-from) / 0.35), transparent 60%), radial-gradient(700px 350px at 100% 100%, hsl(var(--grad-to) / 0.30), transparent 60%)",
          }}
        />
        <div className="grid items-center gap-6 lg:grid-cols-[1fr_200px]">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/5 px-3 py-1 text-xs font-medium uppercase tracking-wider text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              {t.home.badge}
            </div>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
              {t.home.headlineLead}{" "}
              <span className="brand-gradient">{t.home.headlineHighlight}</span>{" "}
              {t.home.headlineTrail}
            </h1>
            <p className="mt-3 max-w-2xl text-sm text-muted-foreground sm:text-base">
              {t.home.intro}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button asChild size="default" className="btn-glow">
                <Link href="/conversation">
                  <MessageSquare className="h-4 w-4" />
                  {t.home.ctaPrimary}
                </Link>
              </Button>
              <Button asChild variant="outline" size="default">
                <Link href="/vocabulary/review">
                  <BookOpen className="h-4 w-4" />
                  {t.home.ctaSecondary}
                </Link>
              </Button>
            </div>
            {/* Per-CEFR-level donuts: live progress headline right
                under the CTA so the user sees their growth on landing. */}
            <div className="mt-6">
              <MasteryRings />
            </div>
          </div>
          {/* Friendly bear — desktop only, mirrors the landing-page treatment
              so the brand mascot greets the user inside the app too. */}
          <div className="hidden lg:block">
            <div className="relative mx-auto aspect-square w-full max-w-[200px]">
              <Image
                src="/mascot/bear-happy.png"
                alt=""
                fill
                sizes="200px"
                className="object-contain drop-shadow-[0_6px_16px_rgba(0,0,0,0.2)]"
                priority
              />
            </div>
          </div>
        </div>
      </section>

      <TodayPlan />
      <DailyGoal />

      <section>
        <button
          type="button"
          onClick={() => setStatsOpen((v) => !v)}
          className={cn(
            "flex w-full items-center justify-between rounded-md border bg-card/30 px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground transition-colors",
            "hover:border-primary/40 hover:text-foreground"
          )}
        >
          <span className="inline-flex items-center gap-2">
            <BarChart3 className="h-3.5 w-3.5" />
            {t.home.statsToggle}
          </span>
          {statsOpen ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>
        {statsOpen && (
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            <MasteryStat />
            <WeaknessTop3 />
          </div>
        )}
      </section>

      <WordOfDay />

      <section>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          {t.home.sectionLabel}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <Link key={f.href} href={f.href} className="group">
              <Card className="neon-card h-full bg-card/60 transition-transform">
                <CardHeader>
                  <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg brand-gradient-bg text-white shadow-sm">
                    <f.icon className="h-4 w-4" />
                  </div>
                  <CardTitle className="mt-3 text-base">{f.title}</CardTitle>
                  <CardDescription>{f.description}</CardDescription>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
