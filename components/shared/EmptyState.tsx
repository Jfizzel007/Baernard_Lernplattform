"use client";

import Link from "next/link";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface CtaSpec {
  label: string;
  href?: string;
  onClick?: () => void;
  variant?: "default" | "outline";
}

/**
 * Consistent empty-state card used across pages with no data yet.
 *
 * Three slots:
 *   - icon: optional decorative icon
 *   - title + description: explains the page is empty (don't blame the user)
 *   - cta: 1-2 buttons that lead the user to the next useful action
 *
 * Tone: warm, encouraging, never "you have nothing". Always frames it as
 * "next step" instead of "missing".
 */
export function EmptyState({
  icon: Icon,
  mascot,
  title,
  description,
  primaryCta,
  secondaryCta,
  className,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  /** Optional bear mascot filename without extension (e.g. "bear-surprised").
   *  When set, displaces the icon. Resolves to /mascot/{name}.png. */
  mascot?: string;
  title: string;
  description: string;
  primaryCta?: CtaSpec;
  secondaryCta?: CtaSpec;
  className?: string;
}) {
  return (
    <Card className={cn("neon-card", className)}>
      <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
        {mascot ? (
          <div className="relative h-28 w-28">
            <Image
              src={`/mascot/${mascot}.png`}
              alt=""
              fill
              sizes="112px"
              className="object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.18)]"
            />
          </div>
        ) : Icon ? (
          <div className="grid h-12 w-12 place-items-center rounded-2xl brand-gradient-bg text-white">
            <Icon className="h-5 w-5" />
          </div>
        ) : null}
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="max-w-md text-sm text-muted-foreground">{description}</p>
        {(primaryCta || secondaryCta) && (
          <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
            {primaryCta && <CtaButton spec={primaryCta} fallbackVariant="default" />}
            {secondaryCta && <CtaButton spec={secondaryCta} fallbackVariant="outline" />}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function CtaButton({
  spec,
  fallbackVariant,
}: {
  spec: CtaSpec;
  fallbackVariant: "default" | "outline";
}) {
  const variant = spec.variant ?? fallbackVariant;
  if (spec.href) {
    return (
      <Button asChild variant={variant}>
        <Link href={spec.href}>{spec.label}</Link>
      </Button>
    );
  }
  return (
    <Button variant={variant} onClick={spec.onClick}>
      {spec.label}
    </Button>
  );
}
