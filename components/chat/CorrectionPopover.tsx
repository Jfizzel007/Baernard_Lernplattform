"use client";

import { useState } from "react";
import { Pencil, Plus, Check, Loader2 } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useT } from "@/lib/i18n";
import { useUserStore } from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import type { ParsedCorrection } from "@/lib/ai/prompts/correctionInstructions";

export function CorrectionPopover({ corrections }: { corrections: ParsedCorrection[] }) {
  const t = useT();
  if (corrections.length === 0) return null;
  return (
    <Popover>
      <PopoverTrigger className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900 transition-colors hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
        <Pencil className="h-3 w-3" />
        {t.conversation.correction.pill(corrections.length)}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80">
        <div className="space-y-3">
          {corrections.map((c, i) => (
            <div key={i} className="space-y-1.5">
              {i > 0 && <div className="border-t border-border/50 pt-3" />}
              <div className="flex items-center justify-between">
                <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {t.conversation.correction.heading(i + 1)}
                </div>
                <SaveCorrectionButton correction={c} />
              </div>
              <div className="text-sm">
                <span className="rounded bg-rose-100 px-1.5 py-0.5 text-rose-900 line-through decoration-rose-700/60 dark:bg-rose-500/10 dark:text-rose-200">
                  {c.original}
                </span>
                <span className="mx-1.5 text-muted-foreground">→</span>
                <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200">
                  {c.corrected}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">{c.explanation}</p>
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function SaveCorrectionButton({ correction }: { correction: ParsedCorrection }) {
  const t = useT();
  const { toast } = useToast();
  const cefrLevel = useUserStore((s) => s.cefrLevel);
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");

  const save = async () => {
    if (state !== "idle") return;
    setState("saving");
    try {
      // Use the corrected phrase as the lemma context, and the wrong/right pair
      // as the example. Claude's vocab/extract will canonicalize the lemma.
      const res = await fetch("/api/vocab/extract", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          word: correction.corrected,
          contextSentence: `Wrong: "${correction.original}" → Right: "${correction.corrected}". ${correction.explanation}`,
          level: cefrLevel,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      setState("saved");
      toast({ variant: "success", title: t.correctionExtras.saved });
    } catch (err) {
      setState("idle");
      toast({
        variant: "error",
        title: t.saveWord.saveFailed,
        description: err instanceof Error ? err.message : String(err),
      });
    }
  };

  return (
    <button
      type="button"
      onClick={save}
      disabled={state !== "idle"}
      aria-label={t.correctionExtras.saveAria}
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide transition-colors",
        state === "saved"
          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
          : "border-border/70 bg-background text-muted-foreground hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
      )}
    >
      {state === "saving" ? (
        <Loader2 className="h-2.5 w-2.5 animate-spin" />
      ) : state === "saved" ? (
        <Check className="h-2.5 w-2.5" />
      ) : (
        <Plus className="h-2.5 w-2.5" />
      )}
    </button>
  );
}
