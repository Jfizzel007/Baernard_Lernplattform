"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { GraduationCap, Loader2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { useUserStore } from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import type { CefrLevel } from "@/lib/cefr";

interface CambridgeStatus {
  applicable: boolean;
  total?: number;
  existing?: number;
  missing?: number;
}

/**
 * Cambridge YLE official wordlists are only published for A1 and A2. For
 * higher levels we hide the quickstart entirely.
 *
 * - A1 user → import Pre-A1 Starters + A1 Movers in one click.
 * - A2 user → import A2 Flyers in one click.
 *
 * The card hides itself once every Cambridge word for the level is already in
 * the user's collection, so the prompt naturally disappears after the first
 * full import. It comes back if the user switches level or imports a wordlist
 * that newly covers the level.
 *
 * Auto-import: on first launch with an empty collection and an A1/A2 level,
 * the sets are imported silently so the user has something to study right away.
 */
export function CambridgeQuickstart({ existingCardCount }: { existingCardCount: number }) {
  const t = useT();
  const { toast } = useToast();
  const router = useRouter();
  const cefrLevel = useUserStore((s) => s.cefrLevel);
  const dailyNewLimit = useUserStore((s) => s.dailyNewLimit);
  const cambridgeAutoImportDone = useUserStore((s) => s.cambridgeAutoImportDone);
  const setCambridgeAutoImportDone = useUserStore((s) => s.setCambridgeAutoImportDone);
  const hydrated = useUserStore((s) => s.hydrated);

  const [importing, setImporting] = useState(false);
  const [status, setStatus] = useState<CambridgeStatus | null>(null);

  const setIdsForLevel = (level: CefrLevel): string[] => {
    if (level === "A1") return ["cambridge-starters", "cambridge-movers"];
    if (level === "A2") return ["cambridge-flyers"];
    return [];
  };

  const refreshStatus = async () => {
    if (cefrLevel !== "A1" && cefrLevel !== "A2") {
      setStatus({ applicable: false });
      return;
    }
    try {
      const res = await fetch(`/api/vocab/cambridge-status?level=${cefrLevel}`);
      const data = (await res.json()) as CambridgeStatus;
      setStatus(data);
    } catch {
      // Non-fatal: leave the card visible and let the user decide.
      setStatus({ applicable: true, missing: 1 });
    }
  };

  // Status whenever the level changes (or on mount after hydration).
  useEffect(() => {
    if (!hydrated) return;
    void refreshStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, cefrLevel]);

  const importSets = async (silent = false) => {
    const ids = setIdsForLevel(cefrLevel);
    if (ids.length === 0) {
      if (!silent) {
        toast({ title: t.cambridgeQuickstart.notForLevel });
      }
      return 0;
    }
    setImporting(true);
    try {
      let totalAdded = 0;
      for (const setId of ids) {
        const res = await fetch("/api/vocab/import-set", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ setId, dailyLimit: dailyNewLimit }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Import failed");
        totalAdded += data.added as number;
      }
      if (!silent) {
        toast({
          variant: "success",
          title:
            totalAdded > 0
              ? t.cambridgeQuickstart.success(totalAdded)
              : t.cambridgeQuickstart.nothingToAdd,
        });
      } else if (totalAdded > 0) {
        toast({
          variant: "success",
          title: t.cambridgeQuickstart.autoImportToast(totalAdded),
        });
      }
      // Re-run the server page so the vocabulary list shows the new cards
      // (VocabularyContent syncs its local state from the fresh props).
      if (totalAdded > 0) router.refresh();
      // Refresh status so the card hides itself when fully imported.
      await refreshStatus();
      return totalAdded;
    } catch (err) {
      if (!silent) {
        toast({
          variant: "error",
          title: t.cambridgeQuickstart.failed,
          description: err instanceof Error ? err.message : String(err),
        });
      }
      return 0;
    } finally {
      setImporting(false);
    }
  };

  // First-launch auto-import: when the user is at A1 / A2 with an empty
  // collection AND has never run an auto-import, silently import the
  // Cambridge sets for their level so they have something to study from
  // minute one.
  useEffect(() => {
    if (!hydrated) return;
    if (cambridgeAutoImportDone) return;
    if (existingCardCount > 0) {
      setCambridgeAutoImportDone(true);
      return;
    }
    if (cefrLevel !== "A1" && cefrLevel !== "A2") {
      setCambridgeAutoImportDone(true);
      return;
    }
    void importSets(true).then(() => setCambridgeAutoImportDone(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  // Hide for B1+.
  if (cefrLevel !== "A1" && cefrLevel !== "A2") return null;
  // Status not loaded yet → render nothing (avoids a flash of the import card
  // for users who already imported).
  if (status === null) return null;
  // Not applicable for this level (defensive).
  if (!status.applicable) return null;
  // Fully imported → hide the card. The user can re-import any time via
  // /lessons → "Vorgegebene Wortlisten" if they ever delete words.
  if (typeof status.missing === "number" && status.missing === 0) return null;

  const buttonLabel =
    cefrLevel === "A1" ? t.cambridgeQuickstart.importA1 : t.cambridgeQuickstart.importA2;

  return (
    <Card className="neon-card border-amber-400/30">
      <CardHeader>
        <div className="flex items-center gap-2">
          <div className="grid h-8 w-8 place-items-center rounded-md bg-gradient-to-br from-amber-400 to-orange-500 text-white">
            <GraduationCap className="h-4 w-4" />
          </div>
          <CardTitle className="text-base">{t.cambridgeQuickstart.title}</CardTitle>
        </div>
        <CardDescription>{t.cambridgeQuickstart.description}</CardDescription>
      </CardHeader>
      <CardContent>
        <Button onClick={() => importSets(false)} disabled={importing}>
          {importing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {t.cambridgeQuickstart.importing}
            </>
          ) : (
            <>
              <GraduationCap className="h-4 w-4" />
              {buttonLabel}
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
