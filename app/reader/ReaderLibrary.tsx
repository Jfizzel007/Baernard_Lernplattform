"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BookOpen, Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useT } from "@/lib/i18n";
import { useUserStore } from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import { EmptyState } from "@/components/shared/EmptyState";
import { formatRelative } from "@/lib/utils";

interface SavedTextItem {
  id: string;
  title: string;
  source: string | null;
  cefrLevel: string | null;
  createdAt: string;
  wordCount: number;
}

export function ReaderLibrary() {
  const t = useT();
  const language = useUserStore((s) => s.language);
  const { toast } = useToast();
  const [items, setItems] = useState<SavedTextItem[] | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [source, setSource] = useState("");
  const [saving, setSaving] = useState(false);

  const refresh = async () => {
    try {
      const res = await fetch("/api/reader/text");
      const data = await res.json();
      setItems((data.items as SavedTextItem[]) ?? []);
    } catch {
      setItems([]);
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  const submit = async () => {
    if (!title.trim() || !content.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/reader/text", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
          source: source.trim() || undefined,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(
          err.error === "text_limit_reached"
            ? t.reader.textLimitReached(err.limit)
            : (err.error ?? "Save failed")
        );
      }
      toast({ variant: "success", title: t.reader.saved });
      setTitle("");
      setContent("");
      setSource("");
      setShowForm(false);
      await refresh();
    } catch (err) {
      toast({
        variant: "error",
        title: t.reader.saveFailed,
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string, name: string) => {
    if (!confirm(t.reader.deleteConfirm(name))) return;
    const res = await fetch(`/api/reader/text/${id}`, { method: "DELETE" });
    if (res.ok) {
      setItems((prev) => prev?.filter((x) => x.id !== id) ?? null);
      toast({ variant: "success", title: t.reader.deleted });
    } else {
      toast({ variant: "error", title: t.reader.deleteFailed });
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t.reader.title}</h1>
          <p className="text-sm text-muted-foreground">{t.reader.subtitle}</p>
        </div>
        <Button onClick={() => setShowForm((v) => !v)}>
          <Plus className="h-4 w-4" />
          {showForm ? t.reader.cancelImport : t.reader.importNew}
        </Button>
      </header>

      {showForm && (
        <Card className="neon-card">
          <CardHeader>
            <CardTitle className="text-base">{t.reader.formTitle}</CardTitle>
            <CardDescription>{t.reader.formDesc}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input
              placeholder={t.reader.titlePlaceholder}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              aria-label={t.a11y.titleField}
            />
            <Textarea
              placeholder={t.reader.contentPlaceholder}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              aria-label={t.a11y.textContentField}
              rows={10}
              className="font-mono text-sm"
            />
            <Input
              placeholder={t.reader.sourcePlaceholder}
              value={source}
              onChange={(e) => setSource(e.target.value)}
              aria-label={t.a11y.sourceField}
            />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setShowForm(false)}>
                {t.common.cancel}
              </Button>
              <Button onClick={submit} disabled={!title.trim() || !content.trim() || saving}>
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t.reader.saving}
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    {t.reader.save}
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {items === null ? (
        <Card className="neon-card">
          <CardContent className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            {t.common.loading}
          </CardContent>
        </Card>
      ) : items.length === 0 ? (
        <EmptyState
          mascot="bear-surprised"
          title={t.reader.emptyTitle}
          description={t.reader.emptyDesc}
          primaryCta={{
            label: t.reader.importNew,
            onClick: () => setShowForm(true),
          }}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {items.map((it) => (
            <Card key={it.id} className="neon-card group flex flex-col">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base">{it.title}</CardTitle>
                  <button
                    type="button"
                    onClick={() => remove(it.id, it.title)}
                    className="opacity-0 transition-opacity group-hover:opacity-100"
                    aria-label={t.reader.delete}
                    title={t.reader.delete}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                  </button>
                </div>
                <CardDescription>
                  {t.reader.wordsCount(it.wordCount)} · {formatRelative(it.createdAt, language)}
                </CardDescription>
                {it.source && (
                  <p className="truncate text-[11px] text-muted-foreground">{it.source}</p>
                )}
              </CardHeader>
              <CardContent className="mt-auto">
                <Button asChild variant="default" size="sm" className="w-full">
                  <Link href={`/reader/${it.id}`}>
                    <BookOpen className="h-3.5 w-3.5" />
                    {t.reader.open}
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
