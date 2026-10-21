"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sparkles, Pencil, Trash2, Search, Library, CheckSquare, Square, AlertCircle } from "lucide-react";
import { CEFR_LEVELS, CEFR_LEVEL_COLORS, type CefrLevel } from "@/lib/cefr";
import { cn, formatRelative } from "@/lib/utils";
import { useT } from "@/lib/i18n";
import { useUserStore } from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import { CardEditDialog } from "@/components/vocab/CardEditDialog";
import { CambridgeQuickstart } from "@/components/vocab/CambridgeQuickstart";
import { EmptyState } from "@/components/shared/EmptyState";
import { getFrequencyRank } from "@/lib/vocab-sets/frequency";

export interface VocabCardView {
  id: string;
  word: string;
  translation: string;
  definition: string;
  exampleSentence: string;
  cefrLevel: string;
  nextReviewAt: string;
  imageUrl?: string | null;
  tags?: string | null;
}

export function VocabularyContent({
  cards: initialCards,
  dueCount,
  totalCount,
}: {
  cards: VocabCardView[];
  dueCount: number;
  /** Real card count in the DB. The `cards` list above is capped at 200 for rendering. */
  totalCount?: number;
}) {
  const t = useT();
  const { toast } = useToast();
  const now = Date.now();
  // Decide whether "Alles erledigt" applies — only when both the queue is empty
  // AND the user has hit today's vocab goal. Otherwise we want the CTA to nudge
  // them to keep going (with a bonus pull if the queue is empty).
  const goalProgressVocab = useUserStore((s) => s.goalProgress.vocab);
  const language = useUserStore((s) => s.language);
  const dailyNewLimit = useUserStore((s) => s.dailyNewLimit);
  const goalReached = goalProgressVocab >= dailyNewLimit;

  const [cards, setCards] = useState(initialCards);
  // Adopt fresh server data after router.refresh() (e.g. Cambridge import).
  // RSC props keep their identity between refreshes, so local edits/deletes
  // aren't clobbered by ordinary re-renders.
  const [syncedCards, setSyncedCards] = useState(initialCards);
  if (initialCards !== syncedCards) {
    setSyncedCards(initialCards);
    setCards(initialCards);
  }
  const [query, setQuery] = useState("");
  // Multi-select: empty Set means "all levels". Toggling a level chip
  // adds/removes that level; the "Alle" chip clears the set.
  const [levelFilter, setLevelFilter] = useState<Set<CefrLevel>>(new Set());
  const [editing, setEditing] = useState<VocabCardView | null>(null);
  const [sortMode, setSortMode] = useState<"due" | "frequency" | "alphabet">("due");
  // Multi-select state for bulk-delete. Empty set = no selection mode.
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const filterActive = levelFilter.size > 0;
  const toggleLevel = (lvl: CefrLevel) => {
    setLevelFilter((prev) => {
      const next = new Set(prev);
      if (next.has(lvl)) next.delete(lvl);
      else next.add(lvl);
      return next;
    });
  };

  // When a level filter is active, the global `dueCount` (computed server
  // side across all cards) overstates what tapping "Üben" will actually
  // load. Recompute from the client-side card array so the button label
  // and disabled state match what the review will pull. The 10k client
  // cap means this is exact for ≤10k cards and slightly low above that —
  // acceptable until pagination ships.
  const effectiveDueCount = filterActive
    ? cards.filter(
        (c) =>
          levelFilter.has(c.cefrLevel as CefrLevel) &&
          new Date(c.nextReviewAt).getTime() <= now
      ).length
    : dueCount;

  // Build the "Karten üben" URL — preserves the existing bonus-when-nothing-due
  // behaviour and tacks on `?levels=A1,A2` when the user has chosen a level
  // subset, so the review page only pulls cards from those levels.
  const buildReviewUrl = () => {
    const params = new URLSearchParams();
    if (effectiveDueCount === 0 && !goalReached) {
      params.set("bonus", String(Math.max(1, dailyNewLimit - goalProgressVocab)));
    }
    if (filterActive) {
      params.set("levels", [...levelFilter].sort().join(","));
    }
    const qs = params.toString();
    return qs ? `/vocabulary/review?${qs}` : "/vocabulary/review";
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matched = cards.filter((c) => {
      if (filterActive && !levelFilter.has(c.cefrLevel as CefrLevel)) return false;
      if (!q) return true;
      return (
        c.word.toLowerCase().includes(q) ||
        c.translation.toLowerCase().includes(q) ||
        c.definition.toLowerCase().includes(q)
      );
    });
    if (sortMode === "frequency") {
      return matched.slice().sort((a, b) => {
        const ra = getFrequencyRank(a.word);
        const rb = getFrequencyRank(b.word);
        if (ra === rb) return a.word.localeCompare(b.word);
        return ra - rb;
      });
    }
    if (sortMode === "alphabet") {
      return matched.slice().sort((a, b) => a.word.localeCompare(b.word));
    }
    return matched; // "due" — already in nextReviewAt asc from server
  }, [cards, query, levelFilter, sortMode]);

  const handleEditSaved = (updated: VocabCardView) => {
    setCards((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    setEditing(null);
    toast({ variant: "success", title: t.vocabulary.editSaved });
  };

  const toggleSelected = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBulkDelete = async () => {
    if (selected.size === 0) return;
    if (!confirm(t.vocabulary.bulkDeleteConfirm(selected.size))) return;
    setBulkDeleting(true);
    try {
      const ids = [...selected];
      const res = await fetch("/api/vocab/bulk-delete", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ids }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Bulk delete failed");
      setCards((prev) => prev.filter((c) => !selected.has(c.id)));
      setSelected(new Set());
      toast({
        variant: "success",
        title: t.vocabulary.bulkDeleted(data.deleted ?? ids.length),
      });
    } catch (err) {
      toast({
        variant: "error",
        title: t.vocabulary.bulkDeleteFailed,
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setBulkDeleting(false);
    }
  };

  const handleDelete = async (card: VocabCardView) => {
    if (!confirm(t.vocabulary.deleteConfirm(card.word))) return;
    const res = await fetch(`/api/vocab/${card.id}`, { method: "DELETE" });
    if (!res.ok) {
      toast({ variant: "error", title: t.vocabulary.deleteFailed });
      return;
    }
    setCards((prev) => prev.filter((c) => c.id !== card.id));
    toast({ variant: "success", title: t.vocabulary.deleted });
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t.vocabulary.title}</h1>
          <p className="text-sm text-muted-foreground">
            {t.vocabulary.summary(totalCount ?? cards.length, dueCount)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline">
            <Link href="/vocabulary/sets">
              <Library className="h-4 w-4" />
              {t.vocabulary.browseSets}
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/vocabulary/forgotten">
              <AlertCircle className="h-4 w-4" />
              {t.vocabulary.forgottenLink}
            </Link>
          </Button>
          <Button asChild disabled={effectiveDueCount === 0 && goalReached}>
            <Link href={buildReviewUrl()}>
              <Sparkles className="h-4 w-4" />
              {t.vocabulary.reviewCta(effectiveDueCount, goalReached)}
            </Link>
          </Button>
        </div>
      </header>

      <CambridgeQuickstart existingCardCount={cards.length} />

      {cards.length === 0 ? (
        <EmptyState
          mascot="bear-surprised"
          title={t.vocabulary.emptyTitle}
          description={t.vocabulary.emptyDesc}
          primaryCta={{
            label: t.vocabulary.browseSets,
            href: "/vocabulary/sets",
          }}
          secondaryCta={{
            label: t.vocabulary.startConversation,
            href: "/conversation",
          }}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.vocabulary.searchPlaceholder}
                aria-label={t.a11y.searchVocab}
                className="pl-8"
              />
            </div>
            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as typeof sortMode)}
              className="h-9 rounded-md border border-input bg-background px-2 text-xs font-medium"
              aria-label={t.vocabulary.sortLabel}
              title={t.vocabulary.sortLabel}
            >
              <option value="due">{t.vocabulary.sortByDue}</option>
              <option value="frequency">{t.vocabulary.sortByFrequency}</option>
              <option value="alphabet">{t.vocabulary.sortByAlphabet}</option>
            </select>
            <div className="flex flex-wrap gap-1">
              <FilterChip
                active={!filterActive}
                onClick={() => setLevelFilter(new Set())}
              >
                {t.vocabulary.allLevels}
              </FilterChip>
              {CEFR_LEVELS.map((lvl) => (
                <FilterChip
                  key={lvl}
                  active={levelFilter.has(lvl)}
                  onClick={() => toggleLevel(lvl)}
                >
                  {lvl}
                </FilterChip>
              ))}
            </div>
          </div>

          {selected.size > 0 && (
            // sticky below the h-14 Nav (which is sticky top-0 z-40); without
            // top-16 the bulk bar slides under the Nav and becomes invisible.
            <div className="sticky top-16 z-30 flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card/95 px-4 py-2 shadow-md backdrop-blur">
              <span className="text-sm font-medium">
                {t.vocabulary.bulkSelected(selected.size)}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelected(new Set())}
                  disabled={bulkDeleting}
                >
                  {t.vocabulary.bulkClear}
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={handleBulkDelete}
                  disabled={bulkDeleting}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t.vocabulary.bulkDelete}
                </Button>
              </div>
            </div>
          )}

          {filtered.length === 0 ? (
            <p className="rounded-md border bg-muted/20 p-6 text-center text-sm text-muted-foreground">
              {t.vocabulary.noMatch}
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((c) => {
                const due = new Date(c.nextReviewAt).getTime() <= now;
                const isSelected = selected.has(c.id);
                return (
                  <Card
                    key={c.id}
                    className={cn(
                      "neon-card group relative overflow-hidden transition-shadow",
                      isSelected && "ring-2 ring-primary"
                    )}
                  >
                    {/* Selection checkbox — top-left. Always faintly visible
                        so the user discovers bulk-mode; lights up on hover
                        and stays solid once selection is non-empty. */}
                    <button
                      type="button"
                      onClick={() => toggleSelected(c.id)}
                      className={cn(
                        "absolute left-2 top-2 z-10 rounded p-1 text-muted-foreground transition-opacity",
                        isSelected
                          ? "text-primary opacity-100"
                          : selected.size > 0
                            ? "opacity-100 hover:text-foreground"
                            : "opacity-40 hover:opacity-100"
                      )}
                      aria-label={
                        isSelected ? t.vocabulary.bulkDeselect : t.vocabulary.bulkSelect
                      }
                    >
                      {isSelected ? (
                        <CheckSquare className="h-4 w-4" />
                      ) : (
                        <Square className="h-4 w-4" />
                      )}
                    </button>
                    <CardHeader className="pb-3 pl-9">
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="text-lg">{c.word}</CardTitle>
                        <Badge
                          variant="outline"
                          className={cn(
                            "h-5 text-[10px]",
                            CEFR_LEVEL_COLORS[c.cefrLevel as CefrLevel]
                          )}
                        >
                          {c.cefrLevel}
                        </Badge>
                      </div>
                      <CardDescription>{c.translation}</CardDescription>
                    </CardHeader>
                    {c.imageUrl && (
                      <div className="px-6 pb-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={c.imageUrl}
                          alt={c.word}
                          className="h-32 w-full rounded-md object-cover"
                          loading="lazy"
                        />
                      </div>
                    )}
                    <CardContent className="space-y-2 pb-4 text-sm">
                      <p className="text-muted-foreground">{c.definition}</p>
                      <p className="rounded-md bg-muted/40 px-3 py-2 text-xs italic">
                        "{c.exampleSentence}"
                      </p>
                      <div className="flex items-center justify-between">
                        <p
                          className={cn(
                            "text-xs",
                            due ? "font-medium text-primary" : "text-muted-foreground"
                          )}
                        >
                          {due
                            ? t.vocabulary.dueNow
                            : t.vocabulary.nextReview(formatRelative(c.nextReviewAt, language))}
                        </p>
                        <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                          <button
                            onClick={() => setEditing(c)}
                            className="rounded p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
                            aria-label={t.vocabulary.editAria}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(c)}
                            className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            aria-label={t.vocabulary.deleteAria}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      {editing && (
        <CardEditDialog
          card={editing}
          onClose={() => setEditing(null)}
          onSaved={handleEditSaved}
        />
      )}
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors",
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-input bg-background text-muted-foreground hover:border-primary/40"
      )}
    >
      {children}
    </button>
  );
}
