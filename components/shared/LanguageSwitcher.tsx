"use client";

import { useUserStore, LANGUAGES, type Language } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const FLAG: Record<Language, string> = {
  de: "🇩🇪",
  en: "🇬🇧",
};

const SHORT: Record<Language, string> = {
  de: "DE",
  en: "EN",
};

export function LanguageSwitcher() {
  const language = useUserStore((s) => s.language);
  const setLanguage = useUserStore((s) => s.setLanguage);
  const t = useT();

  return (
    <div
      role="group"
      aria-label={t.language.ariaChange}
      className="inline-flex items-center rounded-md border border-input bg-background p-0.5 text-xs font-semibold"
    >
      {LANGUAGES.map((l) => {
        const active = l === language;
        return (
          <button
            key={l}
            onClick={() => setLanguage(l)}
            aria-pressed={active}
            className={cn(
              "inline-flex items-center gap-1 rounded px-2 py-1 transition-colors",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <span aria-hidden>{FLAG[l]}</span>
            <span>{SHORT[l]}</span>
          </button>
        );
      })}
    </div>
  );
}
