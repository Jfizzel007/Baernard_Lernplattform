"use client";

import { useState, type ReactNode } from "react";
import { Loader2, BookmarkPlus } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { useT } from "@/lib/i18n";
import type { CefrLevel } from "@/lib/cefr";

interface SaveWordPopoverProps {
  sentence: string;
  level: CefrLevel;
  children: ReactNode;
}

export function SaveWordPopover({ sentence, level, children }: SaveWordPopoverProps) {
  const [open, setOpen] = useState(false);
  const [word, setWord] = useState("");
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  const t = useT();

  const handleSave = async () => {
    const w = word.trim();
    // Enter bypasses the disabled Save button — don't fire a second extract.
    if (!w || saving) return;
    setSaving(true);
    try {
      const res = await fetch("/api/vocab/extract", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ word: w, contextSentence: sentence, level }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error ?? "Save failed");
      toast({
        variant: "success",
        title: t.saveWord.savedTitle(j.card.word),
        description: `${j.card.translation} — ${j.card.definition}`,
      });
      setWord("");
      setOpen(false);
    } catch (err) {
      toast({
        variant: "error",
        title: t.saveWord.saveFailed,
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent align="start" className="w-72">
        <div className="space-y-3">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <BookmarkPlus className="h-3 w-3" />
              {t.saveWord.title}
            </div>
            <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
              {t.saveWord.from} "{sentence}"
            </p>
          </div>
          <Input
            autoFocus
            value={word}
            onChange={(e) => setWord(e.target.value)}
            placeholder={t.saveWord.placeholder}
            aria-label={t.saveWord.title}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSave();
            }}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button size="sm" disabled={saving || !word.trim()} onClick={handleSave}>
              {saving && <Loader2 className="h-3 w-3 animate-spin" />}
              {t.common.save}
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
