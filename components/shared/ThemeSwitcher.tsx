"use client";

import { Palette, Check } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { THEMES, useUserStore, type Theme } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const PREVIEW: Record<
  Theme,
  { bg: string; from: string; via: string; to: string; ring: string; sample: string }
> = {
  vibrant: {
    bg: "bg-white",
    from: "from-violet-400",
    via: "via-pink-400",
    to: "to-orange-400",
    ring: "ring-violet-400/50",
    sample: "bg-gradient-to-br from-violet-100 via-pink-100 to-orange-100",
  },
  paper: {
    bg: "bg-[#fbf5ec]",
    from: "from-emerald-700",
    via: "via-amber-500",
    to: "to-orange-500",
    ring: "ring-emerald-700/40",
    sample:
      "bg-[radial-gradient(circle_at_15%_15%,rgba(204,168,127,0.55),transparent_55%),radial-gradient(circle_at_85%_85%,rgba(64,128,96,0.35),transparent_55%),linear-gradient(180deg,#fbf5ec,#f4ead8)]",
  },
  sunset: {
    bg: "bg-[#f0c9a4]",
    from: "from-rose-500",
    via: "via-orange-400",
    to: "to-amber-400",
    ring: "ring-orange-500/60",
    sample:
      "bg-[radial-gradient(circle_at_15%_10%,rgba(255,180,120,0.85),transparent_60%),radial-gradient(circle_at_85%_80%,rgba(252,165,90,0.7),transparent_55%),linear-gradient(180deg,#f5d4ad,#e8b187)]",
  },
  forest: {
    bg: "bg-[#c5d3bf]",
    from: "from-emerald-700",
    via: "via-lime-700",
    to: "to-amber-700",
    ring: "ring-emerald-700/60",
    sample:
      "bg-[radial-gradient(circle_at_15%_10%,rgba(150,180,140,0.7),transparent_60%),radial-gradient(circle_at_85%_85%,rgba(180,150,110,0.55),transparent_55%),linear-gradient(180deg,#c8d6c2,#b6c7ac)]",
  },
  galaxy: {
    bg: "bg-[#0a0a1f]",
    from: "from-violet-500",
    via: "via-fuchsia-600",
    to: "to-cyan-400",
    ring: "ring-violet-500/60",
    sample:
      "bg-[radial-gradient(circle_at_25%_15%,rgba(139,92,246,0.6),transparent_55%),radial-gradient(circle_at_85%_80%,rgba(34,211,238,0.5),transparent_55%),linear-gradient(180deg,#070718,#0d0a25)]",
  },
  cyberpunk: {
    bg: "bg-[#0a0014]",
    from: "from-cyan-400",
    via: "via-fuchsia-500",
    to: "to-pink-500",
    ring: "ring-cyan-400/70",
    sample:
      "bg-[linear-gradient(135deg,rgba(0,255,255,0.18)_0%,transparent_40%),linear-gradient(315deg,rgba(255,42,109,0.25)_0%,transparent_40%),linear-gradient(180deg,#0a0014,#1a0033)]",
  },
};

const TAGLINE_KEYS: Record<
  Theme,
  | "vibrantTagline"
  | "paperTagline"
  | "sunsetTagline"
  | "forestTagline"
  | "galaxyTagline"
  | "cyberpunkTagline"
> = {
  vibrant: "vibrantTagline",
  paper: "paperTagline",
  sunset: "sunsetTagline",
  forest: "forestTagline",
  galaxy: "galaxyTagline",
  cyberpunk: "cyberpunkTagline",
};

const LABEL_KEYS: Record<Theme, Theme> = {
  vibrant: "vibrant",
  paper: "paper",
  sunset: "sunset",
  forest: "forest",
  galaxy: "galaxy",
  cyberpunk: "cyberpunk",
};

export function ThemeSwitcher() {
  const theme = useUserStore((s) => s.theme);
  const setTheme = useUserStore((s) => s.setTheme);
  const hydrated = useUserStore((s) => s.hydrated);
  const t = useT();

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2" aria-label={t.theme.ariaChange}>
          <span
            className={cn(
              "inline-block h-3.5 w-3.5 rounded-full bg-gradient-to-br ring-2 ring-offset-2 ring-offset-background",
              PREVIEW[theme].from,
              PREVIEW[theme].via,
              PREVIEW[theme].to,
              PREVIEW[theme].ring
            )}
          />
          <Palette className="hidden h-4 w-4 sm:block" />
          <span className="hidden text-xs font-medium sm:inline">
            {hydrated ? t.theme[LABEL_KEYS[theme]] : t.theme.label}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[320px] p-3">
        <div className="mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {t.theme.sectionTitle}
        </div>
        <div className="space-y-2">
          {THEMES.map((opt) => {
            const active = opt === theme;
            const p = PREVIEW[opt];
            return (
              <button
                key={opt}
                onClick={() => setTheme(opt)}
                className={cn(
                  "group relative flex w-full items-center gap-3 overflow-hidden rounded-lg border p-2 text-left transition-all",
                  active
                    ? "border-primary/60 bg-primary/5"
                    : "border-border hover:border-primary/40 hover:bg-accent/40"
                )}
              >
                <div
                  className={cn(
                    "relative h-12 w-16 shrink-0 overflow-hidden rounded-md ring-1 ring-border",
                    p.sample
                  )}
                >
                  <div
                    className={cn(
                      "absolute inset-x-1 bottom-1 h-1 rounded-full bg-gradient-to-r",
                      p.from,
                      p.via,
                      p.to
                    )}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-sm font-medium">
                    {t.theme[LABEL_KEYS[opt]]}
                    {active && <Check className="h-3.5 w-3.5 text-primary" />}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {t.theme[TAGLINE_KEYS[opt]]}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
