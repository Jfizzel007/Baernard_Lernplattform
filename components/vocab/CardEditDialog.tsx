"use client";

import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useT } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";
import { CEFR_LEVELS, type CefrLevel } from "@/lib/cefr";
import type { VocabCardView } from "@/app/vocabulary/VocabularyContent";

interface Props {
  card: VocabCardView;
  onClose: () => void;
  onSaved: (updated: VocabCardView) => void;
}

export function CardEditDialog({ card, onClose, onSaved }: Props) {
  const t = useT();
  const { toast } = useToast();
  const [word, setWord] = useState(card.word);
  const [translation, setTranslation] = useState(card.translation);
  const [definition, setDefinition] = useState(card.definition);
  const [example, setExample] = useState(card.exampleSentence);
  const [level, setLevel] = useState<CefrLevel>(card.cefrLevel as CefrLevel);
  const [saving, setSaving] = useState(false);
  const [generatingImage, setGeneratingImage] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(card.imageUrl ?? null);

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/vocab/${card.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          word,
          translation,
          definition,
          exampleSentence: example,
          cefrLevel: level,
          imageUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      onSaved(data.card as VocabCardView);
    } catch (err) {
      toast({
        variant: "error",
        title: t.vocabulary.editFailed,
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setSaving(false);
    }
  };

  const generateImage = async () => {
    setGeneratingImage(true);
    try {
      const res = await fetch("/api/vocab/image", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ word, definition, cefrLevel: level }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Image generation failed");
      setImageUrl(data.imageUrl as string);
    } catch (err) {
      toast({
        variant: "error",
        title: t.vocabulary.imageFailed,
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setGeneratingImage(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[150] flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg">
        <Card className="neon-card">
          <CardHeader>
            <CardTitle>{t.vocabulary.editTitle}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Field label={t.vocabulary.fieldWord}>
              <Input value={word} onChange={(e) => setWord(e.target.value)} />
            </Field>
            <Field label={t.vocabulary.fieldTranslation}>
              <Input value={translation} onChange={(e) => setTranslation(e.target.value)} />
            </Field>
            <Field label={t.vocabulary.fieldDefinition}>
              <Textarea
                value={definition}
                onChange={(e) => setDefinition(e.target.value)}
                rows={2}
              />
            </Field>
            <Field label={t.vocabulary.fieldExample}>
              <Textarea
                value={example}
                onChange={(e) => setExample(e.target.value)}
                rows={2}
              />
            </Field>
            <Field label={t.vocabulary.fieldLevel}>
              <Select value={level} onValueChange={(v) => setLevel(v as CefrLevel)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CEFR_LEVELS.map((lvl) => (
                    <SelectItem key={lvl} value={lvl}>
                      {lvl}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">
                  {t.vocabulary.fieldImage}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={generateImage}
                  disabled={generatingImage}
                >
                  {generatingImage ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  {imageUrl ? t.vocabulary.regenerateImage : t.vocabulary.generateImage}
                </Button>
              </div>
              {imageUrl ? (
                <div className="space-y-1.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageUrl}
                    alt={word}
                    className="max-h-48 w-full rounded-md object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setImageUrl(null)}
                    className="text-[11px] font-medium text-muted-foreground underline-offset-2 hover:text-destructive hover:underline"
                  >
                    {t.vocabulary.removeImage}
                  </button>
                </div>
              ) : (
                <p className="rounded-md border border-dashed border-input bg-muted/20 p-3 text-center text-xs text-muted-foreground">
                  {t.vocabulary.noImageYet}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={onClose}>
                {t.common.cancel}
              </Button>
              <Button onClick={save} disabled={saving}>
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {t.common.save}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}
