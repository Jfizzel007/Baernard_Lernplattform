"use client";

import { useState } from "react";
import { Loader2, Sparkles, Plus, Check } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useToast } from "@/components/ui/toast";
import { useT } from "@/lib/i18n";
import { useUserStore } from "@/lib/store";
import { cn } from "@/lib/utils";

interface Suggestion {
  word: string;
  translation: string;
  definition: string;
  exampleSentence: string;
  reason: string;
}

export function KeywordExtractor({ text }: { text: string }) {
  const t = useT();
  const { toast } = useToast();
  const cefrLevel = useUserStore((s) => s.cefrLevel);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<Suggestion[] | null>(null);
  const [savedWords, setSavedWords] = useState<Set<string>>(new Set());

  const fetchSuggestions = async () => {
    if (suggestions) return; // already loaded
    setLoading(true);
    try {
      const res = await fetch("/api/vocab/keywords", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text, level: cefrLevel, count: 3 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Extraction failed");
      setSuggestions((data.suggestions ?? []) as Suggestion[]);
    } catch (err) {
      toast({
        variant: "error",
        title: t.chatExtract.saveFailed,
        description: err instanceof Error ? err.message : String(err),
      });
      setOpen(false);
    } finally {
      setLoading(false);
    }
  };

  const saveWord = async (s: Suggestion) => {
    try {
      const res = await fetch("/api/vocab", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          word: s.word,
          translation: s.translation,
          definition: s.definition,
          exampleSentence: s.exampleSentence,
          cefrLevel,
        }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error ?? "Save failed");
      }
      setSavedWords((prev) => new Set(prev).add(s.word.toLowerCase()));
      toast({ variant: "success", title: t.chatExtract.saved(s.word) });
    } catch (err) {
      toast({
        variant: "error",
        title: t.chatExtract.saveFailed,
        description: err instanceof Error ? err.message : String(err),
      });
    }
  };

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) void fetchSuggestions();
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-background px-2 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground hover:bg-secondary"
        >
          <Sparkles className="h-3 w-3" />
          {t.chatExtract.suggest}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80">
        <div className="space-y-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t.chatExtract.title}
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t.chatExtract.description}
            </p>
          </div>

          {loading && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              {t.chatExtract.extracting}
            </div>
          )}

          {!loading && suggestions && suggestions.length === 0 && (
            <p className="text-xs text-muted-foreground">{t.chatExtract.noneFound}</p>
          )}

          {!loading && suggestions && suggestions.length > 0 && (
            <div className="space-y-2">
              {suggestions.map((s) => {
                const isSaved = savedWords.has(s.word.toLowerCase());
                return (
                  <button
                    key={s.word}
                    onClick={() => !isSaved && void saveWord(s)}
                    disabled={isSaved}
                    className={cn(
                      "group flex w-full items-start gap-2 rounded-md border p-2 text-left transition-colors",
                      isSaved
                        ? "border-emerald-500/40 bg-emerald-500/5"
                        : "border-border hover:border-primary/40 hover:bg-accent/30"
                    )}
                  >
                    <div className="mt-0.5">
                      {isSaved ? (
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <Plus className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2 text-sm">
                        <span className="font-semibold">{s.word}</span>
                        <span className="text-xs text-muted-foreground">{s.translation}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">{s.reason}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
