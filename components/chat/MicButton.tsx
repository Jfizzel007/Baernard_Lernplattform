"use client";

import { useRef, useState } from "react";
import { Mic, Square, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface MicButtonProps {
  onTranscript: (text: string) => void;
  disabled?: boolean;
}

type State = "idle" | "recording" | "uploading";

export function MicButton({ onTranscript, disabled }: MicButtonProps) {
  const [state, setState] = useState<State>("idle");
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const { toast } = useToast();
  const t = useT();

  const start = async () => {
    if (state !== "idle") return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = pickMime();
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        await upload(new Blob(chunksRef.current, { type: recorder.mimeType }));
      };
      recorder.start();
      recorderRef.current = recorder;
      setState("recording");
    } catch (err) {
      console.error(err);
      toast({
        variant: "error",
        title: t.conversation.mic.micUnavailable,
        description: t.conversation.mic.micUnavailableHint,
      });
    }
  };

  const stop = () => {
    if (state !== "recording") return;
    setState("uploading");
    recorderRef.current?.stop();
    recorderRef.current = null;
  };

  const upload = async (blob: Blob) => {
    try {
      const fd = new FormData();
      fd.append("audio", blob, `clip.${extFromMime(blob.type)}`);
      const res = await fetch("/api/transcribe", { method: "POST", body: fd });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error ?? "Transcription failed");
      }
      const { text } = (await res.json()) as { text: string };
      if (text) onTranscript(text);
      else
        toast({
          title: t.conversation.mic.noSpeech,
          description: t.conversation.mic.noSpeechHint,
        });
    } catch (err) {
      toast({
        variant: "error",
        title: t.conversation.mic.transcribeFailed,
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setState("idle");
    }
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={state === "recording" ? stop : start}
      disabled={disabled || state === "uploading"}
      className={cn(
        "gap-1.5",
        state === "recording" && "text-rose-600 hover:text-rose-700"
      )}
      aria-label={state === "recording" ? t.conversation.mic.ariaStop : t.conversation.mic.ariaStart}
    >
      {state === "uploading" ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : state === "recording" ? (
        <Square className="h-4 w-4 fill-current" />
      ) : (
        <Mic className="h-4 w-4" />
      )}
      {state === "recording"
        ? t.conversation.mic.stop
        : state === "uploading"
          ? t.conversation.mic.transcribing
          : t.conversation.mic.speak}
    </Button>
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
