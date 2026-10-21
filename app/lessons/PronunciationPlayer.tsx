"use client";

import { useEffect, useRef, useState } from "react";
import { useTtsPlayer } from "@/lib/audio/useTtsPlayer";
import { ArrowLeft, Loader2, Sparkles, Volume2, Mic, Square, Check, X } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";
import { useUserStore } from "@/lib/store";
import { AudioControls } from "@/components/shared/AudioControls";
import { CEFR_LEVEL_COLORS, type CefrLevel } from "@/lib/cefr";
import { cn } from "@/lib/utils";
import {
  similarityScore,
  diffSpoken,
  type WordDiff,
} from "@/lib/ai/prompts/pronunciationPrompt";

interface Item {
  text: string;
  ipa?: string;
  translation: string;
  focusHint?: string;
}

interface Exercise {
  id: string;
  content: { cefrLevel: CefrLevel; items: Item[] };
}

interface AttemptResult {
  transcript: string;
  similarity: number;
  diff: WordDiff;
}

interface Props {
  level: CefrLevel;
  onBack: () => void;
}

export function PronunciationPlayer({ level, onBack }: Props) {
  const t = useT();
  const { toast } = useToast();
  const { play } = useTtsPlayer();
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [results, setResults] = useState<(AttemptResult | undefined)[]>([]);
  const [generating, setGenerating] = useState(false);
  const [recordingIdx, setRecordingIdx] = useState<number | null>(null);
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);
  const [playingIdx, setPlayingIdx] = useState<number | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  // Hold the live mic stream in a ref so the unmount cleanup can stop it.
  // Previously the stream was a local const only stopped in recorder.onstop;
  // navigating away mid-recording left the mic track (and OS LED) on.
  const streamRef = useRef<MediaStream | null>(null);
  // Set synchronously before `await getUserMedia` — `recordingIdx` only flips
  // after the await, so a double click used to open two mics.
  const startingRef = useRef(false);
  const unmountedRef = useRef(false);

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      const r = recorderRef.current;
      recorderRef.current = null;
      if (r) {
        // Detach onstop first: it uploads + scores the clip (paid Whisper
        // call, goal counted) — not wanted when the user leaves mid-recording.
        r.onstop = null;
        try {
          r.stop();
        } catch {
          /* recorder may already be inactive */
        }
      }
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    };
  }, []);

  const generate = async () => {
    setGenerating(true);
    setResults([]);
    try {
      const res = await fetch("/api/exercises/pronunciation", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ level }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Generation failed");
      setExercise(data.exercise as Exercise);
      setResults(new Array((data.exercise.content as Exercise["content"]).items.length).fill(undefined));
    } catch (err) {
      toast({
        variant: "error",
        title: t.lessons.pronunciation.genFailed,
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setGenerating(false);
    }
  };

  const playReference = async (idx: number, text: string) => {
    if (playingIdx !== null) return;
    setPlayingIdx(idx);
    try {
      await play(text);
    } catch {
      /* swallow — hook surfaces failures via resolved promise */
    } finally {
      setPlayingIdx(null);
    }
  };

  const startRecording = async (idx: number) => {
    if (recordingIdx !== null || startingRef.current) return;
    startingRef.current = true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Unmounted while the permission prompt / device open was pending.
      if (unmountedRef.current) {
        stream.getTracks().forEach((tr) => tr.stop());
        return;
      }
      streamRef.current = stream;
      const mimeType = pickMime();
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (streamRef.current === stream) streamRef.current = null;
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType });
        await uploadAndScore(idx, blob);
      };
      recorder.start();
      recorderRef.current = recorder;
      setRecordingIdx(idx);
    } catch (err) {
      toast({
        variant: "error",
        title: t.conversation.mic.micUnavailable,
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      startingRef.current = false;
    }
  };

  const stopRecording = () => {
    if (recordingIdx === null) return;
    recorderRef.current?.stop();
    recorderRef.current = null;
    setUploadingIdx(recordingIdx);
    setRecordingIdx(null);
  };

  const uploadAndScore = async (idx: number, blob: Blob) => {
    if (!exercise) return;
    try {
      const fd = new FormData();
      fd.append("audio", blob, `clip.${extFromMime(blob.type)}`);
      const res = await fetch("/api/transcribe", { method: "POST", body: fd });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error ?? "Transcription failed");
      }
      const { text } = (await res.json()) as { text: string };
      const expected = exercise.content.items[idx].text;
      const sim = similarityScore(expected, text);
      const diff = diffSpoken(expected, text);
      setResults((prev) => {
        const next = [...prev];
        next[idx] = { transcript: text, similarity: sim, diff };
        return next;
      });
      useUserStore.getState().trackGoal("pronunciation", 1);
    } catch (err) {
      toast({
        variant: "error",
        title: t.conversation.mic.transcribeFailed,
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setUploadingIdx(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" />
          {t.lessons.sets.back}
        </Button>
        <div className="flex items-center gap-2">
          <AudioControls />
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-xs font-semibold",
              CEFR_LEVEL_COLORS[level]
            )}
          >
            {level}
          </span>
        </div>
      </div>

      {!exercise && (
        <Card className="neon-card">
          <CardHeader>
            <div className="text-lg font-semibold">{t.lessons.pronunciation.cardTitle}</div>
            <p className="text-sm text-muted-foreground">{t.lessons.pronunciation.intro}</p>
          </CardHeader>
          <CardContent>
            <Button onClick={generate} disabled={generating} className="w-full">
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t.lessons.pronunciation.generating}
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  {t.lessons.pronunciation.generate}
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {exercise && (
        <div className="space-y-3">
          {exercise.content.items.map((item, i) => {
            const result = results[i];
            const isRecording = recordingIdx === i;
            const isUploading = uploadingIdx === i;
            const isPlaying = playingIdx === i;
            return (
              <Card key={i} className="neon-card">
                <CardContent className="space-y-3 pt-5">
                  <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
                    <span className="font-semibold">{i + 1}</span>
                    {item.ipa && (
                      <span className="rounded bg-muted/50 px-1.5 py-0.5 font-mono text-[11px] normal-case">
                        {item.ipa}
                      </span>
                    )}
                  </div>
                  <p className="text-lg font-medium leading-relaxed">{item.text}</p>
                  <p className="text-xs italic text-muted-foreground">{item.translation}</p>
                  {item.focusHint && (
                    <p className="text-xs text-muted-foreground">
                      💡 {item.focusHint}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => playReference(i, item.text)}
                      disabled={playingIdx !== null}
                    >
                      {isPlaying ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5" />
                      )}
                      {t.lessons.pronunciation.listen}
                    </Button>
                    <Button
                      size="sm"
                      onClick={isRecording ? stopRecording : () => startRecording(i)}
                      disabled={isUploading || (recordingIdx !== null && !isRecording)}
                      className={cn(isRecording && "bg-rose-600 hover:bg-rose-700")}
                    >
                      {isUploading ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          {t.conversation.mic.transcribing}
                        </>
                      ) : isRecording ? (
                        <>
                          <Square className="h-3.5 w-3.5 fill-current" />
                          {t.lessons.pronunciation.stop}
                        </>
                      ) : (
                        <>
                          <Mic className="h-3.5 w-3.5" />
                          {t.lessons.pronunciation.recordIt}
                        </>
                      )}
                    </Button>
                  </div>

                  {result && (
                    <div
                      className={cn(
                        "space-y-2 rounded-md border p-3",
                        result.similarity >= 0.85
                          ? "border-emerald-500/40 bg-emerald-500/5"
                          : result.similarity >= 0.6
                            ? "border-amber-500/40 bg-amber-500/5"
                            : "border-rose-500/40 bg-rose-500/5"
                      )}
                    >
                      <div className="flex items-center gap-2 text-sm font-semibold">
                        {result.similarity >= 0.85 ? (
                          <Check className="h-4 w-4 text-emerald-500" />
                        ) : result.similarity >= 0.6 ? (
                          <Sparkles className="h-4 w-4 text-amber-500" />
                        ) : (
                          <X className="h-4 w-4 text-rose-500" />
                        )}
                        {Math.round(result.similarity * 100)}% {t.lessons.pronunciation.match}
                      </div>
                      <div className="text-xs">
                        <span className="text-muted-foreground">{t.lessons.pronunciation.heard} </span>
                        <span className="italic">"{result.transcript}"</span>
                      </div>
                      <div className="flex flex-wrap gap-1 text-xs">
                        {result.diff.expected.map((w, idx) => (
                          <span
                            key={idx}
                            className={cn(
                              "rounded px-1.5 py-0.5",
                              result.diff.matched[idx] === "ok"
                                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                : "bg-rose-500/15 text-rose-700 line-through dark:text-rose-300"
                            )}
                          >
                            {w}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}

          <Button onClick={generate} variant="outline" className="w-full" disabled={generating}>
            {generating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {t.lessons.pronunciation.tryAnother}
          </Button>
        </div>
      )}
    </div>
  );
}

function pickMime(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"];
  return candidates.find((c) => MediaRecorder.isTypeSupported(c));
}

function extFromMime(mime: string): string {
  if (mime.includes("webm")) return "webm";
  if (mime.includes("mp4")) return "m4a";
  if (mime.includes("ogg")) return "ogg";
  return "webm";
}
