"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Loader2,
  Mic,
  MicOff,
  Sparkles,
  Lightbulb,
  Check,
  Wand2,
  RotateCw,
  Volume2,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { useUserStore } from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import { CEFR_LEVEL_COLORS, type CefrLevel } from "@/lib/cefr";
import { cn } from "@/lib/utils";

interface Issue {
  original: string;
  corrected: string;
  explanation: string;
}

interface VocabUpgrade {
  youUsed: string;
  couldSay: string;
  nuance: string;
}

interface Feedback {
  headline: string;
  overallScore: number;
  strongest: string;
  issues: Issue[];
  vocabUpgrades: VocabUpgrade[];
  nextFocus: string;
}

interface Props {
  level: CefrLevel;
  onBack: () => void;
}

const PROMPTS_DE = [
  "Erzähl von deinem heutigen Tag.",
  "Beschreibe ein Buch, einen Film oder eine Serie, die du zuletzt gesehen hast.",
  "Was war das Beste, was dir diese Woche passiert ist?",
  "Erkläre, was du an deinem Job/Studium magst — und was nicht.",
  "Erzähl von einem Reiseziel, das du gerne mal sehen möchtest.",
  "Was würdest du jemandem empfehlen, der gerade nach Deutschland zieht?",
  "Beschreibe deinen idealen Sonntag.",
  "Wovor hast du Respekt — und warum?",
];

const PROMPTS_EN = [
  "Tell me about your day so far.",
  "Describe a book, film or show you've recently enjoyed.",
  "What was the best thing that happened to you this week?",
  "Explain what you like — and don't like — about your job/studies.",
  "Tell me about a place you'd love to visit.",
  "What advice would you give someone moving to Germany?",
  "Describe your perfect Sunday.",
  "What scares you a little — and why?",
];

const MAX_RECORDING_MS = 120_000; // 2 min cap

export function VoiceJournalPlayer({ level, onBack }: Props) {
  const t = useT();
  const { toast } = useToast();
  const language = useUserStore((s) => s.language);
  const [promptIdx, setPromptIdx] = useState(() =>
    Math.floor(Math.random() * PROMPTS_DE.length)
  );
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [coaching, setCoaching] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef<number>(0);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const replayAudioRef = useRef<HTMLAudioElement | null>(null);
  const startingRef = useRef(false); // guard against rapid mic toggle
  const unmountedRef = useRef(false);

  const prompts = language === "de" ? PROMPTS_DE : PROMPTS_EN;
  const prompt = prompts[promptIdx];

  // Stop everything cleanly on unmount. Uses refs (not the `audioUrl`
  // state value) so the stale-closure on the empty deps array doesn't
  // bite — the cleanup runs once and reads the latest URL via ref.
  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      const r = recorderRef.current;
      recorderRef.current = null;
      if (r && r.state !== "inactive") {
        // Detach onstop first: it would transcribe + coach the clip (two
        // paid calls, goal counted) after the user already left.
        r.onstop = null;
        try {
          r.stop();
        } catch {
          /* ignore */
        }
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
      }
      if (tickRef.current) clearInterval(tickRef.current);
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = null;
      }
      if (replayAudioRef.current) {
        replayAudioRef.current.pause();
        replayAudioRef.current.src = "";
        replayAudioRef.current = null;
      }
    };
  }, []);

  // Keep the URL ref in sync with state so the unmount cleanup sees the
  // latest value.
  useEffect(() => {
    audioUrlRef.current = audioUrl;
  }, [audioUrl]);

  const startRecording = async () => {
    if (recording || startingRef.current) return;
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
        stream.getTracks().forEach((tr) => tr.stop());
        if (streamRef.current === stream) streamRef.current = null;
        if (tickRef.current) {
          clearInterval(tickRef.current);
          tickRef.current = null;
        }
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType });
        if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
        const newUrl = URL.createObjectURL(blob);
        setAudioUrl(newUrl);
        await transcribeAndCoach(blob);
      };
      recorder.start();
      recorderRef.current = recorder;
      startedAtRef.current = Date.now();
      setElapsed(0);
      // This closure outlives the render it was created in, so the 2-min cap
      // relies on stopRecording() reading the recorder ref, not `recording`
      // state (which is still false here and made the cap never fire).
      tickRef.current = setInterval(() => {
        const e = Math.floor((Date.now() - startedAtRef.current) / 1000);
        setElapsed(e);
        if (e * 1000 >= MAX_RECORDING_MS) stopRecording();
      }, 200);
      setRecording(true);
    } catch (err) {
      // If we got a stream but failed before wiring the recorder, free it.
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
      }
      toast({
        variant: "error",
        title: t.lessons.voiceJournal.micUnavailable,
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      startingRef.current = false;
    }
  };

  const stopRecording = () => {
    // Ref-based guard (not `recording` state) — also called from the timer's
    // stale closure, see startRecording.
    const r = recorderRef.current;
    if (!r) return;
    recorderRef.current = null;
    setRecording(false);
    if (r.state !== "inactive") {
      try {
        r.stop();
      } catch {
        /* ignore */
      }
    }
  };

  const transcribeAndCoach = async (blob: Blob) => {
    setUploading(true);
    setTranscript(null);
    setFeedback(null);
    try {
      // Step 1: transcribe via Whisper.
      const fd = new FormData();
      fd.append("audio", blob, `journal.${extFromMime(blob.type)}`);
      const tRes = await fetch("/api/transcribe", { method: "POST", body: fd });
      if (!tRes.ok) {
        const j = await tRes.json().catch(() => ({}));
        throw new Error(j.error ?? "Transcription failed");
      }
      const { text } = (await tRes.json()) as { text: string };
      setTranscript(text);
      setUploading(false);

      if (!text.trim()) {
        toast({
          variant: "error",
          title: t.lessons.voiceJournal.emptyTranscript,
        });
        return;
      }

      // Step 2: ask Claude for coaching.
      setCoaching(true);
      const fbRes = await fetch("/api/voice-journal", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ transcript: text, level }),
      });
      const fbData = await fbRes.json();
      if (!fbRes.ok) throw new Error(fbData.error ?? "Coaching failed");
      setFeedback(fbData.feedback as Feedback);
      // Voice journal is essentially writing practice for spoken English.
      useUserStore.getState().trackGoal("writing", 1);
    } catch (err) {
      toast({
        variant: "error",
        title: t.lessons.voiceJournal.failed,
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setUploading(false);
      setCoaching(false);
    }
  };

  const reset = () => {
    setTranscript(null);
    setFeedback(null);
    setElapsed(0);
    setPromptIdx(Math.floor(Math.random() * prompts.length));
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }
    if (replayAudioRef.current) {
      replayAudioRef.current.pause();
      replayAudioRef.current.src = "";
      replayAudioRef.current = null;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" />
          {t.lessons.sets.back}
        </Button>
        <span
          className={cn(
            "rounded-full px-2.5 py-0.5 text-xs font-semibold",
            CEFR_LEVEL_COLORS[level]
          )}
        >
          {level}
        </span>
      </div>

      <Card className="neon-card">
        <CardHeader>
          <div className="flex items-center gap-2">
            <div className="grid h-9 w-9 place-items-center rounded-md bg-gradient-to-br from-rose-500 to-orange-500 text-white">
              <Mic className="h-4 w-4" />
            </div>
            <CardTitle>{t.lessons.voiceJournal.title}</CardTitle>
          </div>
          <CardDescription>{t.lessons.voiceJournal.intro}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Prompt */}
          <div className="rounded-lg border bg-card/40 p-4">
            <p className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">
              {t.lessons.voiceJournal.promptLabel}
            </p>
            <p className="mt-1 text-base">{prompt}</p>
            <button
              type="button"
              onClick={() => setPromptIdx((i) => (i + 1) % prompts.length)}
              className="mt-2 inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
              disabled={recording || uploading || coaching}
            >
              <RotateCw className="h-3 w-3" />
              {t.lessons.voiceJournal.nextPrompt}
            </button>
          </div>

          {/* Mic */}
          {!feedback && !uploading && !coaching && (
            <div className="flex flex-col items-center gap-2 py-2">
              <Button
                size="lg"
                onClick={recording ? stopRecording : startRecording}
                aria-label={
                  recording ? t.a11y.voiceJournalStop : t.a11y.voiceJournalStart
                }
                className={cn(
                  "h-16 w-16 rounded-full p-0",
                  recording && "bg-rose-500 hover:bg-rose-600 animate-pulse"
                )}
              >
                {recording ? (
                  <MicOff className="h-6 w-6" />
                ) : (
                  <Mic className="h-6 w-6" />
                )}
              </Button>
              <span className="tabular-nums text-sm text-muted-foreground">
                {recording
                  ? formatTime(elapsed) + " / " + formatTime(MAX_RECORDING_MS / 1000)
                  : t.lessons.voiceJournal.tapToStart}
              </span>
              <p className="max-w-md text-center text-[11px] text-muted-foreground">
                {t.lessons.voiceJournal.tip}
              </p>
            </div>
          )}

          {(uploading || coaching) && (
            <div className="flex flex-col items-center gap-2 py-6 text-sm text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
              {uploading ? t.lessons.voiceJournal.transcribing : t.lessons.voiceJournal.coaching}
            </div>
          )}

          {transcript && !uploading && (
            <div>
              <div className="flex items-center justify-between">
                <p className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">
                  {t.lessons.voiceJournal.transcript}
                </p>
                {audioUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      // Reuse one audio element across replay clicks, but always
                      // (re)bind it to the CURRENT audioUrl. After a second
                      // recording the previous blob URL is revoked + replaced;
                      // the old code reused the stale element still pointing at
                      // the revoked URL, so replay silently played nothing.
                      if (!replayAudioRef.current) {
                        replayAudioRef.current = new Audio();
                      }
                      const el = replayAudioRef.current;
                      el.pause();
                      if (el.src !== audioUrl) el.src = audioUrl;
                      el.currentTime = 0;
                      void el.play();
                    }}
                    className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
                  >
                    <Volume2 className="h-3 w-3" />
                    {t.lessons.voiceJournal.replayAudio}
                  </button>
                )}
              </div>
              <p className="mt-1 rounded-md border bg-muted/30 p-3 text-sm italic">
                "{transcript}"
              </p>
            </div>
          )}

          {feedback && (
            <div className="space-y-3">
              <div className="rounded-xl border border-primary/30 bg-primary/5 p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-sm font-semibold">{feedback.headline}</p>
                  <span className="text-2xl font-semibold tabular-nums">
                    {Math.round(feedback.overallScore * 100)}%
                  </span>
                </div>
                <p className="mt-1 inline-flex items-start gap-1 text-xs text-emerald-700 dark:text-emerald-300">
                  <Check className="mt-0.5 h-3 w-3" />
                  {feedback.strongest}
                </p>
              </div>

              {feedback.issues.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {t.lessons.voiceJournal.issuesLabel}
                  </p>
                  {feedback.issues.map((iss, i) => (
                    <div key={i} className="rounded-md border border-rose-500/30 bg-rose-500/5 p-3">
                      <div className="text-xs">
                        <span className="text-rose-700 line-through dark:text-rose-300">
                          {iss.original}
                        </span>
                        {" → "}
                        <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                          {iss.corrected}
                        </span>
                      </div>
                      <p className="mt-1 inline-flex items-start gap-1 text-[11px] text-muted-foreground">
                        <Lightbulb className="mt-0.5 h-3 w-3" />
                        {iss.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {feedback.vocabUpgrades.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {t.lessons.voiceJournal.upgradesLabel}
                  </p>
                  {feedback.vocabUpgrades.map((up, i) => (
                    <div
                      key={i}
                      className="rounded-md border border-amber-500/30 bg-amber-500/5 p-3"
                    >
                      <div className="text-xs">
                        <span className="text-muted-foreground">{up.youUsed}</span>
                        {" → "}
                        <span className="font-semibold">{up.couldSay}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        {up.nuance}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <div className="rounded-md border border-primary/30 bg-primary/5 p-3">
                <p className="inline-flex items-start gap-1 text-xs">
                  <Wand2 className="mt-0.5 h-3 w-3 text-primary" />
                  <span>
                    <strong>{t.lessons.voiceJournal.nextFocusLabel}:</strong>{" "}
                    {feedback.nextFocus}
                  </span>
                </p>
              </div>

              <div className="flex justify-end">
                <Button onClick={reset}>
                  <Sparkles className="h-4 w-4" />
                  {t.lessons.voiceJournal.tryAnother}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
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

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}
