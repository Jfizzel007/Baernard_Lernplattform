"use client";

import { cn } from "@/lib/utils";
import { Volume2, BookmarkPlus } from "lucide-react";
import { CorrectionPopover } from "./CorrectionPopover";
import { KeywordExtractor } from "./KeywordExtractor";
import { SaveWordPopover } from "@/components/vocab/SaveWordPopover";
import { ClickablePronunciationText } from "@/components/shared/ClickablePronunciationText";
import { useT } from "@/lib/i18n";
import type { ParsedCorrection } from "@/lib/ai/prompts/correctionInstructions";
import type { CefrLevel } from "@/lib/cefr";

export interface ChatMessageView {
  id?: string;
  role: "user" | "assistant";
  content: string;
  corrections?: ParsedCorrection[] | null;
  pending?: boolean;
}

interface ChatMessageBubbleProps {
  message: ChatMessageView;
  level: CefrLevel;
  onPlayAudio?: (text: string) => void;
}

export function ChatMessageBubble({ message, level, onPlayAudio }: ChatMessageBubbleProps) {
  const isUser = message.role === "user";
  const t = useT();
  return (
    <div
      className={cn(
        "flex w-full animate-fade-in flex-col gap-1.5",
        isUser ? "items-end" : "items-start"
      )}
    >
      <div
        className={cn(
          "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm",
          isUser
            ? "rounded-br-md bg-primary text-primary-foreground"
            : "rounded-bl-md bg-card text-card-foreground border"
        )}
      >
        {message.content ? (
          !isUser && !message.pending ? (
            <ClickablePronunciationText text={message.content} />
          ) : (
            message.content
          )
        ) : message.pending && !isUser ? (
          <TypingDots />
        ) : (
          ""
        )}
      </div>
      <div className={cn("flex items-center gap-2", isUser ? "flex-row-reverse" : "")}>
        {isUser && message.corrections && message.corrections.length > 0 && (
          <CorrectionPopover corrections={message.corrections} />
        )}
        {!isUser && message.content && !message.pending && (
          <>
            <SaveWordPopover sentence={message.content} level={level}>
              <button
                className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-background px-2 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground hover:bg-secondary"
                aria-label={t.conversation.bubble.saveWordAria}
              >
                <BookmarkPlus className="h-3 w-3" />
                {t.conversation.bubble.saveWord}
              </button>
            </SaveWordPopover>
            <KeywordExtractor text={message.content} />
            {onPlayAudio && (
              <button
                onClick={() => onPlayAudio(message.content)}
                className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-background px-2 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground hover:bg-secondary"
                aria-label={t.conversation.bubble.playAria}
              >
                <Volume2 className="h-3 w-3" />
                {t.conversation.bubble.play}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function TypingDots() {
  return (
    <span className="inline-flex items-center gap-1 py-1">
      <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-muted-foreground/70" />
      <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-muted-foreground/70 [animation-delay:0.15s]" />
      <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-muted-foreground/70 [animation-delay:0.3s]" />
    </span>
  );
}
