"use client";

import { useMemo, useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { PronunciationBadge } from "./PronunciationBadge";
import { normalizeWord } from "@/lib/pronounce/client";

interface Props {
  text: string;
  className?: string;
}

interface Token {
  text: string;
  isWord: boolean;
}

/** Split a paragraph into word / non-word tokens so we can wrap only words. */
function tokenize(text: string): Token[] {
  const out: Token[] = [];
  // Match letter/apostrophe runs as words; everything else stays verbatim.
  const re = /([\p{L}][\p{L}']*)|([^\p{L}]+)/gu;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m[1]) out.push({ text: m[1], isWord: true });
    else out.push({ text: m[2] ?? "", isWord: false });
  }
  return out;
}

/**
 * Renders prose where every word is a tiny click target. Clicking a word
 * pops up its IPA transcription and a play button (native sample if
 * dictionaryapi.dev has one, otherwise the OpenAI TTS voice as fallback).
 * Text selection / copy still work because we don't intercept selection.
 */
export function ClickablePronunciationText({ text, className }: Props) {
  const tokens = useMemo(() => tokenize(text), [text]);
  return (
    <span className={className}>
      {tokens.map((tok, i) =>
        tok.isWord ? (
          <WordToken key={i} word={tok.text} />
        ) : (
          <span key={i}>{tok.text}</span>
        )
      )}
    </span>
  );
}

function WordToken({ word }: { word: string }) {
  // Only render the popover for words we can plausibly look up. Pure-digit or
  // single-letter tokens (after normalisation) are skipped to keep the UX quiet.
  const normalized = normalizeWord(word);
  const lookupable = normalized.length >= 2;
  const [open, setOpen] = useState(false);

  if (!lookupable) return <>{word}</>;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <span
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setOpen(true);
            }
          }}
          className="cursor-pointer rounded transition-colors hover:bg-primary/10"
        >
          {word}
        </span>
      </PopoverTrigger>
      <PopoverContent side="top" className="w-auto p-2">
        <div className="flex flex-col items-start gap-1.5">
          <div className="text-sm font-semibold">{normalized}</div>
          {/* Defer the IPA fetch until the popover actually opens. */}
          {open && <PronunciationBadge word={normalized} eager size="sm" />}
        </div>
      </PopoverContent>
    </Popover>
  );
}
