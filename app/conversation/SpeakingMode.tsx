"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Mic, Square, X, Volume2, Waves } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ClickablePronunciationText } from "@/components/shared/ClickablePronunciationText";
import { useToast } from "@/components/ui/toast";
import { useT } from "@/lib/i18n";
import { useUserStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { ChatMessageView } from "@/components/chat/ChatMessageBubble";

type MicState = "idle" | "recording" | "uploading" | "thinking" | "playing";

interface Props {
  open: boolean;
  onClose: () => void;
  messages: ChatMessageView[];
  /** Resolves false when the chat request failed (no reply will arrive). */
  send: (text: string) => Promise<boolean>;
  pending: boolean;
}

/**
 * Full-screen speaking mode. The user holds a single big mic button to talk,
 * release stops the recording, audio is transcribed and sent through the chat
 * pipeline, the assistant reply is auto-played via TTS, and the mic re-arms
 * itself when playback ends (unless auto-listen is off). ESC closes the modal.
 */
export function SpeakingMode({ open, onClose, messages, send, pending }: Props) {
  const t = useT();
  const { toast } = useToast();
  const ttsVoice = useUserStore((s) => s.ttsVoice);
  const ttsSpeed = useUserStore((s) => s.ttsSpeed);
  const ttsAccent = useUserStore((s) => s.ttsAccent);

  const [micState, setMicState] = useState<MicState>("idle");
  const [autoListen, setAutoListen] = useState(true);
  const [level, setLevel] = useState(0);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastSpokenKeyRef = useRef<string>("");
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);
  // Tracks whether we should re-arm the mic when the current TTS playback
  // ends — set true whenever AI talks back, cleared on close / toggle off.
  const shouldRearmRef = useRef(false);
  // Mirror of `open` so async callbacks (the re-arm setTimeout, getUserMedia
  // continuation) read the CURRENT open state, not the value captured in
  // their closure. Without this, closing the modal during the 400ms re-arm
  // beat still re-acquired the mic (LED back on, stray recording).
  const openRef = useRef(open);
  useEffect(() => {
    openRef.current = open;
  }, [open]);
  // Prevents two concurrent startRecording() calls (mic button + re-arm
  // timer firing together) from both acquiring the mic before either has
  // assigned recorderRef.
  const startingRef = useRef(false);
  // True when the last send() from this modal failed. A mid-stream error
  // leaves a partial (non-pending) reply behind; autoplay must not read it.
  const sendFailedRef = useRef(false);

  const cleanupAudioGraph = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      void audioContextRef.current.close();
    }
    audioContextRef.current = null;
    analyserRef.current = null;
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    streamRef.current = null;
    setLevel(0);
  }, []);

  // Throws away a live recording. onstop is detached first: stopping the
  // recorder (or its tracks) fires it, which would still transcribe + send
  // the half-sentence (paid). Clearing the ref lets startRecording() run
  // again on reopen instead of bailing on a stale recorder.
  const discardRecorder = useCallback(() => {
    const recorder = recorderRef.current;
    if (!recorder) return;
    recorder.onstop = null;
    if (recorder.state !== "inactive") recorder.stop();
    recorderRef.current = null;
  }, []);

  // Hard reset on close so the mic LED in the OS goes off.
  useEffect(() => {
    if (!open) {
      discardRecorder();
      cleanupAudioGraph();
      currentAudioRef.current?.pause();
      currentAudioRef.current = null;
      shouldRearmRef.current = false;
      setMicState("idle");
      lastSpokenKeyRef.current = "";
    }
  }, [open, discardRecorder, cleanupAudioGraph]);

  // Same teardown on unmount (e.g. browser Back with the modal open) — the
  // close branch above never runs then, so mic, AudioContext + rAF loop and
  // TTS kept going. openRef=false makes a pending re-arm timer or
  // getUserMedia continuation bail too.
  useEffect(() => {
    return () => {
      openRef.current = false;
      shouldRearmRef.current = false;
      discardRecorder();
      cleanupAudioGraph();
      currentAudioRef.current?.pause();
      currentAudioRef.current = null;
    };
  }, [discardRecorder, cleanupAudioGraph]);

  // When the modal opens we mark whatever assistant message already exists
  // as "already spoken" so the autoplay effect below doesn't re-narrate it
  // on top of the chat-side playback that's likely still finishing up.
  // Without this seed the user heard the last AI reply twice on first entry.
  useEffect(() => {
    if (!open) return;
    const last = messages[messages.length - 1];
    if (last && last.role === "assistant" && last.content && !last.pending) {
      lastSpokenKeyRef.current = replyKey(messages);
    }
    // Intentionally NOT depending on `messages` — we only want this seed
    // at the moment of opening, not on every subsequent message arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // Watch for a newly-completed assistant message → autoplay it and (if enabled)
  // re-arm the mic when playback ends. Dedup via replyKey() — see its comment
  // for why we must NOT key on the message id (it changes under us on a new
  // conversation's first reply, which used to cause the double-voice bug).
  useEffect(() => {
    if (!open || pending) return;
    const last = messages[messages.length - 1];
    if (!last || last.role !== "assistant" || !last.content || last.pending) return;
    const key = replyKey(messages);
    if (lastSpokenKeyRef.current === key) return;
    lastSpokenKeyRef.current = key;
    // Partial reply of a failed send: mark as spoken, don't play it.
    if (sendFailedRef.current) return;
    shouldRearmRef.current = autoListen;
    void playReply(last.content);
  }, [open, pending, messages, autoListen]);

  const playReply = async (text: string) => {
    setMicState("playing");
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          text,
          voice: ttsVoice,
          speed: ttsSpeed,
          accent: ttsAccent,
        }),
      });
      if (!res.ok) throw new Error("TTS failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      currentAudioRef.current = audio;
      await new Promise<void>((resolve) => {
        audio.onended = () => {
          URL.revokeObjectURL(url);
          resolve();
        };
        audio.onerror = () => {
          URL.revokeObjectURL(url);
          resolve();
        };
        void audio.play().catch(() => resolve());
      });
      currentAudioRef.current = null;
    } catch {
      // Non-fatal — fall back to idle.
    } finally {
      setMicState("idle");
      if (shouldRearmRef.current && openRef.current) {
        shouldRearmRef.current = false;
        // Small delay so the user has a beat between AI and re-arming.
        setTimeout(() => {
          // Re-check via refs — the modal may have closed during the beat,
          // and we must never re-acquire the mic after close.
          if (openRef.current && !recorderRef.current) void startRecording();
        }, 400);
      }
    }
  };

  const startRecording = async () => {
    // Ref-based guards (not micState, which is stale in the re-arm timer's
    // closure): bail if a start is already in flight or a recorder is live.
    if (startingRef.current || recorderRef.current) return;
    startingRef.current = true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // The modal may have closed while the permission prompt was up.
      if (!openRef.current) {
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
        cleanupAudioGraph();
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType });
        await uploadAndSend(blob);
      };
      recorder.start();
      recorderRef.current = recorder;

      // Audio-level meter for the visual pulse.
      try {
        const ctx = new AudioContext();
        audioContextRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        analyser.smoothingTimeConstant = 0.8;
        source.connect(analyser);
        analyserRef.current = analyser;
        const data = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          if (!analyserRef.current) return;
          analyserRef.current.getByteTimeDomainData(data);
          // RMS deviation from 128 (midline) → 0..1ish.
          let sum = 0;
          for (let i = 0; i < data.length; i++) {
            const v = (data[i] - 128) / 128;
            sum += v * v;
          }
          const rms = Math.sqrt(sum / data.length);
          setLevel(Math.min(1, rms * 3));
          rafRef.current = requestAnimationFrame(tick);
        };
        tick();
      } catch {
        // Analyser is purely decorative — recording still works without it.
      }

      setMicState("recording");
    } catch (err) {
      toast({
        variant: "error",
        title: t.conversation.mic.micUnavailable,
        description: err instanceof Error ? err.message : t.conversation.mic.micUnavailableHint,
      });
    } finally {
      startingRef.current = false;
    }
  };

  const stopRecording = () => {
    if (micState !== "recording") return;
    setMicState("uploading");
    recorderRef.current?.stop();
    recorderRef.current = null;
  };

  const uploadAndSend = async (blob: Blob) => {
    try {
      const fd = new FormData();
      fd.append("audio", blob, `clip.${extFromMime(blob.type)}`);
      const res = await fetch("/api/transcribe", { method: "POST", body: fd });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error ?? "Transcription failed");
      }
      const { text } = (await res.json()) as { text: string };
      // Modal closed while transcribing → closing cancels the turn. Setting
      // "thinking" now would leave the mic stuck there on reopen.
      if (!openRef.current) return;
      if (!text) {
        toast({
          title: t.conversation.mic.noSpeech,
          description: t.conversation.mic.noSpeechHint,
        });
        setMicState("idle");
        return;
      }
      setMicState("thinking");
      sendFailedRef.current = false;
      const ok = await send(text);
      // Set before React renders the pending=false update, so the autoplay
      // effect already sees it when it runs for the partial reply.
      sendFailedRef.current = !ok;
      // playReply is triggered by the messages effect above once streaming finishes.
      // On failure send() already surfaced the error and dropped the
      // placeholder, so that effect never fires — leave "thinking" ourselves
      // or the mic stays disabled for good.
      if (!ok) setMicState((s) => (s === "thinking" ? "idle" : s));
    } catch (err) {
      toast({
        variant: "error",
        title: t.conversation.mic.transcribeFailed,
        description: err instanceof Error ? err.message : String(err),
      });
      setMicState("idle");
    }
  };

  if (!open) return null;

  const last = messages[messages.length - 1];
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant" && m.content && !m.pending);
  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  const isRecording = micState === "recording";
  const isBusy = micState === "uploading" || micState === "thinking";
  const isPlaying = micState === "playing";

  const statusLabel =
    micState === "recording"
      ? t.conversation.speakingMode.listening
      : micState === "uploading"
        ? t.conversation.mic.transcribing
        : micState === "thinking"
          ? t.conversation.speakingMode.thinking
          : micState === "playing"
            ? t.conversation.speakingMode.speaking
            : t.conversation.speakingMode.tapToTalk;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background/95 backdrop-blur-md">
      <div className="flex items-center justify-between p-4">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Waves className="h-4 w-4 text-primary" />
          {t.conversation.speakingMode.title}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setAutoListen((v) => !v)}
            className="gap-1.5"
          >
            <Volume2 className={cn("h-4 w-4", autoListen ? "text-primary" : "text-muted-foreground")} />
            <span className="text-xs">
              {autoListen
                ? t.conversation.speakingMode.autoListenOn
                : t.conversation.speakingMode.autoListenOff}
            </span>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label={t.conversation.speakingMode.close}
          >
            <X className="h-5 w-5" />
          </Button>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-between gap-6 px-6 pb-6">
        {/* Recent turns */}
        <div className="flex w-full flex-col gap-3 pt-4">
          {lastUser && (
            <div className="self-end rounded-2xl rounded-br-md bg-primary/15 px-4 py-2 text-sm">
              <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
                {t.conversation.speakingMode.youSaid}
              </div>
              <div className="mt-1">{lastUser.content}</div>
            </div>
          )}
          {lastAssistant && (
            <div className="self-start max-w-[90%] rounded-2xl rounded-bl-md border bg-card px-4 py-2 text-sm">
              <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
                {t.conversation.speakingMode.aiSaid}
              </div>
              <div className="mt-1 leading-relaxed">
                <ClickablePronunciationText text={lastAssistant.content} />
              </div>
            </div>
          )}
          {last?.role === "assistant" && last.pending && (
            <div className="self-start rounded-2xl rounded-bl-md border bg-card px-4 py-2 text-sm text-muted-foreground">
              {t.conversation.speakingMode.thinking}…
            </div>
          )}
        </div>

        {/* Big mic */}
        <div className="flex flex-col items-center gap-4">
          <button
            type="button"
            onClick={isRecording ? stopRecording : startRecording}
            disabled={isBusy || isPlaying}
            aria-label={isRecording ? t.conversation.mic.ariaStop : t.conversation.mic.ariaStart}
            className={cn(
              "relative grid h-32 w-32 place-items-center rounded-full text-white transition-all disabled:cursor-not-allowed disabled:opacity-50",
              isRecording
                ? "bg-rose-500 shadow-[0_0_60px_-10px_rgba(244,63,94,0.6)]"
                : "brand-gradient-bg shadow-[0_0_60px_-15px_var(--brand-glow,rgba(99,102,241,0.6))]"
            )}
            style={
              isRecording
                ? {
                    transform: `scale(${1 + level * 0.25})`,
                  }
                : undefined
            }
          >
            {isBusy ? (
              <Loader2 className="h-12 w-12 animate-spin" />
            ) : isRecording ? (
              <Square className="h-12 w-12 fill-current" />
            ) : (
              <Mic className="h-12 w-12" />
            )}
            {isRecording && (
              <span
                className="pointer-events-none absolute inset-0 -z-10 rounded-full bg-rose-500/30"
                style={{ transform: `scale(${1.4 + level * 0.4})`, transition: "transform 80ms" }}
              />
            )}
          </button>
          <p className="text-sm text-muted-foreground">{statusLabel}</p>
          <p className="text-[11px] text-muted-foreground/70">
            {t.conversation.speakingMode.escHint}
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * Stable dedup key for "which reply did we already speak".
 *
 * Deliberately does NOT use the message id. A brand-new conversation's first
 * reply starts life as an optimistic, id-less message object; once the stream
 * finishes, ConversationClient calls setActiveId() which reloads the thread
 * from the DB and replaces that object with a DB-backed one that DOES have an
 * id. Keying on the id makes the autoplay effect treat the reloaded message
 * as new and play it a second time, slightly offset by the DB roundtrip —
 * the "double-voice" bug.
 *
 * length + full content is identical before and after that swap (same number
 * of messages, same text), so it dedups the swap correctly while staying
 * unique for any genuinely new reply (which changes the count and/or text).
 */
function replyKey(messages: ChatMessageView[]): string {
  const last = messages[messages.length - 1];
  return `n:${messages.length}:${last?.content ?? ""}`;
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
