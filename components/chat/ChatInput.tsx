"use client";

import { useEffect, useRef, useState } from "react";
import { Send, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MicButton } from "./MicButton";
import { useT } from "@/lib/i18n";

interface ChatInputProps {
  onSend: (text: string) => void;
  disabled?: boolean;
  pending?: boolean;
}

export function ChatInput({ onSend, disabled, pending }: ChatInputProps) {
  const [value, setValue] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);
  const t = useT();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [value]);

  const handleSend = () => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue("");
    queueMicrotask(() => ref.current?.focus());
  };

  const handleKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="rounded-xl border bg-card p-3 shadow-sm">
      <Textarea
        ref={ref}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKey}
        placeholder={t.conversation.placeholder}
        aria-label={t.a11y.chatMessage}
        rows={1}
        disabled={disabled}
        className="min-h-[44px] border-0 px-1 py-1 shadow-none focus-visible:ring-0"
      />
      <div className="mt-2 flex items-center justify-between">
        <MicButton
          onTranscript={(text) => setValue((v) => (v ? `${v} ${text}` : text))}
          disabled={disabled}
        />
        <Button onClick={handleSend} disabled={disabled || !value.trim()} size="sm">
          {pending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
          {t.conversation.sendBtn}
        </Button>
      </div>
    </div>
  );
}
