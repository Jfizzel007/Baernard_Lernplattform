"use client";

import { useEffect, useRef, useState } from "react";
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
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  // Set synchronously before `await getUserMedia` — `state` only flips after
  // the await, so a double click used to open two mics.
  const startingRef = useRef(false);
  const unmountedRef = useRef(false);
  const { toast } = useToast();
  const t = useT();

  // Release the mic on unmount. onstop is detached first so leaving
  // mid-recording doesn't still upload + transcribe the clip.
  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      const r = recorderRef.current;
      recorderRef.current = null;
      if (r && r.state !== "inactive") {
        r.onstop = null;
        try {
          r.stop();
        } catch {
          /* ignore */
        }
      }
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    };
  }, []);

  const start = async () => {
    if (state !== "idle" || startingRef.current) return;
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
        await upload(new Blob(chunksRef.current, { type: recorder.mimeType }));
      };
      recorder.start();
      recorderRef.current = recorder;
      setState("recording");
    } catch (err) {
      console.error(err);
      // If we got a stream but failed before wiring the recorder, free it.
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
      toast({
        variant: "error",
        title: t.conversation.mic.micUnavailable,
        description: t.conversation.mic.micUnavailableHint,
      });
    } finally {
      startingRef.current = false;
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
