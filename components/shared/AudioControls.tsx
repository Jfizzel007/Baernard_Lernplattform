"use client";

import { Gauge } from "lucide-react";
import {
  TTS_ACCENTS,
  TTS_SPEEDS,
  useUserStore,
  type TtsAccent,
  type TtsSpeed,
} from "@/lib/store";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * Inline pill row for TTS playback speed (0.5×–1.5×) and accent (US/UK).
 * Reads + writes the persisted user store so the choice survives refreshes
 * and applies to every player that calls /api/tts via the store values.
 */
export function AudioControls({ className }: { className?: string }) {
  const t = useT();
  const ttsSpeed = useUserStore((s) => s.ttsSpeed);
  const setTtsSpeed = useUserStore((s) => s.setTtsSpeed);
  const ttsAccent = useUserStore((s) => s.ttsAccent);
  const setTtsAccent = useUserStore((s) => s.setTtsAccent);

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <div className="inline-flex items-center gap-1 rounded-md border border-input bg-background px-1.5 py-0.5 text-[11px]">
        <Gauge className="h-3 w-3 text-muted-foreground" />
        {(TTS_SPEEDS as readonly TtsSpeed[]).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setTtsSpeed(s)}
            className={cn(
              "rounded px-1.5 py-0.5 font-semibold transition-colors",
              ttsSpeed === s
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
            title={t.audio.speedLabel(s)}
          >
            {s}×
          </button>
        ))}
      </div>
      <div className="inline-flex items-center rounded-md border border-input bg-background px-1.5 py-0.5 text-[11px]">
        {(TTS_ACCENTS as readonly TtsAccent[]).map((a) => (
          <button
            key={a}
            type="button"
            onClick={() => setTtsAccent(a)}
            className={cn(
              "rounded px-2 py-0.5 font-semibold transition-colors",
              ttsAccent === a
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
            title={t.audio.accentLabel(a)}
          >
            {a === "us" ? "🇺🇸 US" : "🇬🇧 UK"}
          </button>
        ))}
      </div>
    </div>
  );
}
