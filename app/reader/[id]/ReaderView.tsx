"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, BookOpen, Check, ClipboardList, Eye, EyeOff, Loader2, Plus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useT } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";
import { EmptyState } from "@/components/shared/EmptyState";
import { useUserStore } from "@/lib/store";
import { cn } from "@/lib/utils";

type Status = "unknown" | "learning" | "known" | "ignored";

interface ReaderData {
  id: string;
  title: string;
  content: string;
  source: string | null;
  cefrLevel: string | null;
  createdAt: string;
  /** word(lowercased) → status */
  wordStatuses: Record<string, Status>;
  /** lowercased words that the user already has as VocabCard */
  cardWords: string[];
}

const STATUS_BG: Record<Status, string> = {
  unknown: "bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 dark:text-rose-200",
  learning: "bg-amber-400/30 hover:bg-amber-400/45 text-amber-900 dark:text-amber-100",
  known: "bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-200",
  ignored: "opacity-50 hover:opacity-80",
};

const STATUS_LABEL_KEY: Record<Status, "unknown" | "learning" | "known" | "ignored"> = {
  unknown: "unknown",
  learning: "learning",
  known: "known",
  ignored: "ignored",
};

export function ReaderView({ id }: { id: string }) {
  const t = useT();
  const { toast } = useToast();
  const cefrLevel = useUserStore((s) => s.cefrLevel);
  const [data, setData] = useState<ReaderData | null>(null);
  const [loadError, setLoadError] = useState<"notFound" | "failed" | null>(null);
  const [colorize, setColorize] = useState(true);

  useEffect(() => {
    // A 404 body ({ error }) must never land in `data` — statusFor would
    // crash on the missing wordStatuses (e.g. opening a deleted text's link).
    fetch(`/api/reader/text/${id}`)
      .then(async (r) => {
        if (!r.ok) {
          setLoadError(r.status === 404 ? "notFound" : "failed");
          return;
        }
        setData((await r.json()) as ReaderData);
      })
      .catch(() => setLoadError("failed"));
  }, [id]);

  // Tokenize the text into renderable runs: words and non-words (whitespace,
  // punctuation, line breaks). We preserve order + original casing/spacing so
  // the rendered text reads naturally.
  const tokens = useMemo(() => {
    if (!data) return [];
    return tokenize(data.content);
  }, [data]);

  // Local mutation overlay so we don't need to re-fetch on each status change.
  const [overrides, setOverrides] = useState<Record<string, Status>>({});
  const cardWordSet = useMemo(
    () => new Set(data?.cardWords ?? []),
    [data?.cardWords]
  );

  const statusFor = (lemma: string): Status => {
    return overrides[lemma] ?? data?.wordStatuses[lemma] ?? "unknown";
  };

  const setStatus = async (lemma: string, status: Status) => {
    setOverrides((prev) => ({ ...prev, [lemma]: status }));
    try {
      await fetch("/api/reader/word", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ word: lemma, status }),
      });
    } catch (err) {
      toast({
        variant: "error",
        title: t.reader.statusFailed,
        description: err instanceof Error ? err.message : String(err),
      });
    }
  };

  const saveAsCard = async (lemma: string) => {
    try {
      const res = await fetch("/api/vocab/extract", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          word: lemma,
          contextSentence: findSentence(data?.content ?? "", lemma) ?? lemma,
          level: cefrLevel,
        }),
      });
      if (!res.ok) {
        const e = await res.json();
        throw new Error(e.error ?? "Save failed");
      }
      // Mark as learning automatically, since it's now in the deck.
      await setStatus(lemma, "learning");
      cardWordSet.add(lemma);
      toast({ variant: "success", title: t.reader.savedAsCard(lemma) });
    } catch (err) {
      toast({
        variant: "error",
        title: t.reader.saveCardFailed,
        description: err instanceof Error ? err.message : String(err),
      });
    }
  };

  if (loadError) {
    const notFound = loadError === "notFound";
    return (
      <EmptyState
        mascot={notFound ? "bear-angry" : "bear-confused"}
        title={notFound ? t.notFound.title : t.errors.title}
        description={notFound ? t.notFound.body : t.errors.body}
        primaryCta={{ label: t.reader.backToLibrary, href: "/reader" }}
      />
    );
  }

  if (!data) {
    return (
      <div className="grid min-h-[40vh] place-items-center text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  // Aggregate counts for the header strip.
  const counts = countByStatus(tokens, statusFor);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href="/reader">
            <ArrowLeft className="h-4 w-4" />
            {t.reader.backToLibrary}
          </Link>
        </Button>
        <div className="flex items-center gap-2">
          <DrillFromTextButton
            tokens={tokens}
            statusFor={statusFor}
            title={data.title}
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setColorize((v) => !v)}
            title={colorize ? t.reader.colorOff : t.reader.colorOn}
          >
            {colorize ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {colorize ? t.reader.colorOff : t.reader.colorOn}
          </Button>
        </div>
      </div>

      <Card className="neon-card">
        <CardHeader>
          <CardTitle className="text-2xl">{data.title}</CardTitle>
          {data.source && (
            <p className="text-xs text-muted-foreground">{data.source}</p>
          )}
          <div className="flex flex-wrap gap-2 pt-2 text-[11px]">
            <CountChip label={t.reader.tier.unknown} value={counts.unknown} className="bg-rose-500/15 text-rose-700 dark:text-rose-200" />
            <CountChip label={t.reader.tier.learning} value={counts.learning} className="bg-amber-500/15 text-amber-700 dark:text-amber-200" />
            <CountChip label={t.reader.tier.known} value={counts.known} className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-200" />
            {counts.ignored > 0 && (
              <CountChip label={t.reader.tier.ignored} value={counts.ignored} className="bg-muted text-muted-foreground" />
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="prose prose-sm max-w-none whitespace-pre-wrap leading-relaxed dark:prose-invert">
            {tokens.map((tok, i) => {
              if (tok.kind !== "word") {
                return <span key={i}>{tok.text}</span>;
              }
              const lemma = tok.text.toLowerCase();
              const st = statusFor(lemma);
              if (!colorize) {
                return <span key={i}>{tok.text}</span>;
              }
              return (
                <WordChip
                  key={i}
                  display={tok.text}
                  lemma={lemma}
                  status={st}
                  inDeck={cardWordSet.has(lemma)}
                  onSetStatus={(s) => setStatus(lemma, s)}
                  onSaveAsCard={() => saveAsCard(lemma)}
                />
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function CountChip({
  label,
  value,
  className,
}: {
  label: string;
  value: number;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium",
        className
      )}
    >
      {label} <strong className="tabular-nums">{value}</strong>
    </span>
  );
}

function WordChip({
  display,
  lemma,
  status,
  inDeck,
  onSetStatus,
  onSaveAsCard,
}: {
  display: string;
  lemma: string;
  status: Status;
  inDeck: boolean;
  onSetStatus: (s: Status) => void;
  onSaveAsCard: () => void;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "rounded px-0.5 transition-colors",
            STATUS_BG[status]
          )}
        >
          {display}
        </button>
      </PopoverTrigger>
      <PopoverContent align="center" className="w-64">
        <div className="space-y-2">
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-semibold">{lemma}</span>
            {inDeck && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                <Check className="h-3 w-3" />
                {t.reader.inDeck}
              </span>
            )}
          </div>
          <p className="text-[11px] text-muted-foreground">
            {t.reader.markAs}
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {(["known", "learning", "unknown", "ignored"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  onSetStatus(s);
                  setOpen(false);
                }}
                className={cn(
                  "rounded-md border px-2 py-1 text-[11px] font-medium transition-colors",
                  status === s ? "border-primary bg-primary/10" : "border-input hover:bg-accent/40"
                )}
              >
                {t.reader.tier[STATUS_LABEL_KEY[s]]}
              </button>
            ))}
          </div>
          {!inDeck && (
            <Button
              size="sm"
              variant="outline"
              className="w-full"
              onClick={() => {
                onSaveAsCard();
                setOpen(false);
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              {t.reader.addToDeck}
            </Button>
          )}
          {inDeck && (
            <p className="text-[10px] text-muted-foreground text-center">
              <BookOpen className="mr-1 inline h-3 w-3" />
              {t.reader.alreadyInDeck}
            </p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

interface Token {
  kind: "word" | "other";
  text: string;
}

function tokenize(text: string): Token[] {
  const re = /([a-zA-Z']+)|([^a-zA-Z']+)/g;
  const out: Token[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m[1]) out.push({ kind: "word", text: m[1] });
    else out.push({ kind: "other", text: m[2] });
  }
  return out;
}

function countByStatus(
  tokens: Token[],
  statusFor: (lemma: string) => Status
): Record<Status, number> {
  const seen = new Set<string>();
  const counts: Record<Status, number> = {
    unknown: 0,
    learning: 0,
    known: 0,
    ignored: 0,
  };
  for (const tok of tokens) {
    if (tok.kind !== "word") continue;
    const lemma = tok.text.toLowerCase();
    if (seen.has(lemma)) continue;
    seen.add(lemma);
    counts[statusFor(lemma)]++;
  }
  return counts;
}

function findSentence(text: string, lemma: string): string | undefined {
  const sentences = text.split(/(?<=[.!?])\s+/);
  const lower = lemma.toLowerCase();
  return sentences.find((s) => s.toLowerCase().includes(lower));
}

/**
 * "Drill from this text" button — collects every word the user has marked
 * as `unknown` or `learning` in this passage and hands them to the cloze
 * generator as focus words. Closes the loop: import → identify gaps →
 * targeted practice on exactly those gaps.
 */
function DrillFromTextButton({
  tokens,
  statusFor,
  title,
}: {
  tokens: Token[];
  statusFor: (lemma: string) => Status;
  title: string;
}) {
  const t = useT();
  const router = useRouter();

  const focusWords = useMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const tok of tokens) {
      if (tok.kind !== "word") continue;
      const lemma = tok.text.toLowerCase();
      if (seen.has(lemma)) continue;
      seen.add(lemma);
      const st = statusFor(lemma);
      if (st === "unknown" || st === "learning") {
        out.push(lemma);
      }
    }
    // Cap at 15 — the cloze generator only places 5 sentences anyway.
    return out.slice(0, 15);
  }, [tokens, statusFor]);

  const disabled = focusWords.length === 0;

  const onClick = () => {
    const params = new URLSearchParams({
      cloze: "1",
      focus: focusWords.join(","),
      headline: `${t.reader.drillHeadlinePrefix}: ${title}`,
    });
    router.push(`/lessons?${params.toString()}`);
  };

  return (
    <Button
      size="sm"
      variant="outline"
      onClick={onClick}
      disabled={disabled}
      title={
        disabled
          ? t.reader.drillNoWordsTooltip
          : t.reader.drillTooltip(focusWords.length)
      }
    >
      <ClipboardList className="h-3.5 w-3.5" />
      {disabled
        ? t.reader.drillButtonEmpty
        : t.reader.drillButton(focusWords.length)}
    </Button>
  );
}
