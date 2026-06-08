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
  send: (text: string) => Promise<void>;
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
  const lastSpokenIdRef = useRef<string>("");
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);
  // Tracks whether we should re-arm the mic when the current TTS playback
  // ends — set true whenever AI talks back, cleared on close / toggle off.
  const shouldRearmRef = useRef(false);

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

  // Hard reset on close / unmount so the mic LED in the OS goes off.
  useEffect(() => {
    if (!open) {
      cleanupAudioGraph();
      currentAudioRef.current?.pause();
      currentAudioRef.current = null;
      shouldRearmRef.current = false;
      setMicState("idle");
      lastSpokenIdRef.current = "";
    }
  }, [open, cleanupAudioGraph]);

  // When the modal opens we mark whatever assistant message already exists
  // as "already spoken" so the autoplay effect below doesn't re-narrate it
  // on top of the chat-side playback that's likely still finishing up.
  // Without this seed the user heard the last AI reply twice on first entry.
  useEffect(() => {
    if (!open) return;
    const last = messages[messages.length - 1];
    if (last && last.role === "assistant" && last.content && !last.pending) {
      const idKey = last.id ?? `len:${messages.length}:${last.content.length}`;
      lastSpokenIdRef.current = idKey;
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
  // re-arm the mic when playback ends. We key on message identity so each reply
  // is only played once even if the array reference changes.
  useEffect(() => {
    if (!open || pending) return;
    const last = messages[messages.length - 1];
    if (!last || last.role !== "assistant" || !last.content || last.pending) return;
    const idKey = last.id ?? `len:${messages.length}:${last.content.length}`;
    if (lastSpokenIdRef.current === idKey) return;
    lastSpokenIdRef.current = idKey;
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
      if (shouldRearmRef.current && open) {
        shouldRearmRef.current = false;
        // Small delay so the user has a beat between AI and re-arming.
        setTimeout(() => {
          if (open && micState !== "recording") void startRecording();
        }, 400);
      }
    }
  };

  const startRecording = async () => {
    if (micState !== "idle") return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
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
      if (!text) {
        toast({
          title: t.conversation.mic.noSpeech,
          description: t.conversation.mic.noSpeechHint,
        });
        setMicState("idle");
        return;
      }
      setMicState("thinking");
      await send(text);
      // playReply is triggered by the messages effect above once streaming finishes.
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
