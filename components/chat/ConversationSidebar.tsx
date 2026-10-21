"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, MessageSquare, Trash2, Loader2, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn, formatRelative } from "@/lib/utils";
import { CEFR_LEVEL_COLORS, type CefrLevel } from "@/lib/cefr";
import { useToast } from "@/components/ui/toast";
import { useT } from "@/lib/i18n";
import { useUserStore } from "@/lib/store";

export interface ConversationSummary {
  id: string;
  title: string | null;
  cefrLevel: string;
  topic: string | null;
  updatedAt: string;
  _count: { messages: number };
}

interface ConversationSidebarProps {
  activeId: string | null;
  onSelect: (id: string | null) => void;
  refreshKey: number;
  onNew: () => void;
}

export function ConversationSidebar({
  activeId,
  onSelect,
  refreshKey,
  onNew,
}: ConversationSidebarProps) {
  const [items, setItems] = useState<ConversationSummary[] | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const { toast } = useToast();
  const t = useT();
  const language = useUserStore((s) => s.language);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/conversations")
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        setItems(d.conversations ?? []);
        setNextCursor(d.nextCursor ?? null);
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const loadMore = useCallback(async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await fetch(
        `/api/conversations?cursor=${encodeURIComponent(nextCursor)}`
      );
      const d = await res.json();
      setItems((prev) => [...(prev ?? []), ...(d.conversations ?? [])]);
      setNextCursor(d.nextCursor ?? null);
    } catch {
      /* leave the existing page in place */
    } finally {
      setLoadingMore(false);
    }
  }, [nextCursor, loadingMore]);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const ok = confirm(t.conversation.sidebar.deleteConfirm);
    if (!ok) return;
    const res = await fetch(`/api/conversations/${id}`, { method: "DELETE" });
    if (!res.ok) {
      toast({ variant: "error", title: t.conversation.sidebar.deleteFailed });
      return;
    }
    setItems((prev) => prev?.filter((c) => c.id !== id) ?? null);
    if (activeId === id) onSelect(null);
  };

  return (
    <aside className="flex h-full flex-col gap-3">
      <Button onClick={onNew} className="w-full justify-start gap-2">
        <Plus className="h-4 w-4" />
        {t.conversation.sidebar.newBtn}
      </Button>

      <div className="flex-1 overflow-y-auto rounded-lg border bg-card/50">
        {items === null ? (
          <div className="flex h-full items-center justify-center p-6 text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
          </div>
        ) : items.length === 0 ? (
          <div className="p-4 text-center text-sm text-muted-foreground">
            <MessageSquare className="mx-auto mb-2 h-5 w-5 opacity-60" />
            {t.conversation.sidebar.empty}
            <br />
            {t.conversation.sidebar.emptyHint}
          </div>
        ) : (
          <ul className="divide-y">
            {/* The list itself stays the same; only the "load more" footer below is new. */}
            {items.map((c) => {
              const isActive = c.id === activeId;
              return (
                <li key={c.id}>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelect(c.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelect(c.id);
                      }
                    }}
                    className={cn(
                      "group flex w-full cursor-pointer items-start gap-2 px-3 py-2.5 text-left transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none",
                      isActive && "bg-accent"
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium">
                          {c.title ?? "Untitled"}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                        <Badge
                          variant="outline"
                          className={cn(
                            "h-4 px-1.5 py-0 text-[10px] font-medium",
                            CEFR_LEVEL_COLORS[c.cefrLevel as CefrLevel]
                          )}
                        >
                          {c.cefrLevel}
                        </Badge>
                        <span>·</span>
                        <span>{t.conversation.sidebar.msgsCount(c._count.messages)}</span>
                        <span>·</span>
                        <span>{formatRelative(c.updatedAt, language)}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleDelete(c.id, e)}
                      className="invisible rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive group-hover:visible"
                      aria-label={t.conversation.sidebar.deleteAria}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
            {nextCursor && (
              <li>
                <button
                  type="button"
                  onClick={loadMore}
                  disabled={loadingMore}
                  className="flex w-full items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent disabled:opacity-50"
                >
                  {loadingMore ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                  {t.conversation.sidebar.loadMore}
                </button>
              </li>
            )}
          </ul>
        )}
      </div>
    </aside>
  );
}
