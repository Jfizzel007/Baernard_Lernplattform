"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useUserStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { LessonsOverview } from "./LessonsOverview";
import { ClozePlayer } from "./ClozePlayer";
import { LevelTestPlayer } from "./LevelTestPlayer";
import { ListeningPlayer } from "./ListeningPlayer";
import { PronunciationPlayer } from "./PronunciationPlayer";
import { WritingPlayer } from "./WritingPlayer";
import { ReadingPlayer } from "./ReadingPlayer";
import { AudioDrillPlayer } from "./AudioDrillPlayer";
import { GrammarReference } from "./GrammarReference";
import { IrregularVerbsPlayer } from "./IrregularVerbsPlayer";
import { CollocationsPlayer } from "./CollocationsPlayer";
import { TranslationPlayer } from "./TranslationPlayer";
import { MixedDrillPlayer } from "./MixedDrillPlayer";
import { VoiceJournalPlayer } from "./VoiceJournalPlayer";
import { WordOrderPlayer } from "./WordOrderPlayer";
import { getTopic } from "@/lib/grammar/topics";

export type LessonView =
  | { kind: "overview" }
  | { kind: "cloze"; focusWords?: string[]; headline?: string; grammarFocus?: { title: string; explanation: string } }
  | { kind: "test" }
  | { kind: "listening" }
  | { kind: "pronunciation" }
  | { kind: "writing" }
  | { kind: "reading" }
  | { kind: "audioDrill" }
  | { kind: "grammar" }
  | { kind: "verbs" }
  | { kind: "collocations" }
  | { kind: "translation" }
  | { kind: "mixed" }
  | { kind: "voiceJournal" }
  | { kind: "wordOrder" };

export default function LessonsPage() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-[40vh] place-items-center text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      }
    >
      <LessonsPageInner />
    </Suspense>
  );
}

function LessonsPageInner() {
  const t = useT();
  const language = useUserStore((s) => s.language);
  const cefrLevel = useUserStore((s) => s.cefrLevel);
  const searchParams = useSearchParams();
  const [view, setView] = useState<LessonView>({ kind: "overview" });

  // Deep-link entry point: /lessons?cloze=1&focus=word1,word2&headline=...
  // Used by the Reader's "Drill from this text" button to jump straight
  // into a focused cloze drill on the user's unknown words.
  useEffect(() => {
    if (searchParams.get("cloze") === "1") {
      const focus = searchParams.get("focus")?.split(",").filter(Boolean) ?? [];
      const headline = searchParams.get("headline") ?? undefined;
      if (focus.length > 0) {
        setView({ kind: "cloze", focusWords: focus, headline });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const back = () => setView({ kind: "overview" });

  const handleGrammarDrill = (topicId: string) => {
    const topic = getTopic(topicId);
    if (!topic) return;
    setView({
      kind: "cloze",
      grammarFocus: {
        title: topic.title.en,
        explanation: topic.explanation.en,
      },
      headline: language === "de" ? `Übung: ${topic.title.de}` : `Drill: ${topic.title.en}`,
    });
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">{t.lessons.title}</h1>
        <p className="text-sm text-muted-foreground">{t.lessons.subtitle}</p>
      </header>

      {view.kind === "overview" && (
        <LessonsOverview level={cefrLevel} onSelect={(v) => setView({ kind: v })} />
      )}
      {view.kind === "cloze" && (
        <ClozePlayer
          level={cefrLevel}
          onBack={back}
          initialFocusWords={view.focusWords}
          headlineOverride={view.headline}
          grammarFocus={view.grammarFocus}
        />
      )}
      {view.kind === "test" && (
        <LevelTestPlayer
          onBack={back}
          onDrillWeaknesses={(words, headline) =>
            setView({ kind: "cloze", focusWords: words, headline })
          }
        />
      )}
      {view.kind === "listening" && <ListeningPlayer level={cefrLevel} onBack={back} />}
      {view.kind === "pronunciation" && <PronunciationPlayer level={cefrLevel} onBack={back} />}
      {view.kind === "writing" && <WritingPlayer level={cefrLevel} onBack={back} />}
      {view.kind === "reading" && <ReadingPlayer level={cefrLevel} onBack={back} />}
      {view.kind === "audioDrill" && <AudioDrillPlayer level={cefrLevel} onBack={back} />}
      {view.kind === "grammar" && (
        <GrammarReference onBack={back} onDrill={handleGrammarDrill} />
      )}
      {view.kind === "verbs" && (
        <IrregularVerbsPlayer level={cefrLevel} onBack={back} />
      )}
      {view.kind === "collocations" && (
        <CollocationsPlayer level={cefrLevel} onBack={back} />
      )}
      {view.kind === "translation" && (
        <TranslationPlayer level={cefrLevel} onBack={back} />
      )}
      {view.kind === "mixed" && (
        <MixedDrillPlayer level={cefrLevel} onBack={back} />
      )}
      {view.kind === "voiceJournal" && (
        <VoiceJournalPlayer level={cefrLevel} onBack={back} />
      )}
      {view.kind === "wordOrder" && (
        <WordOrderPlayer level={cefrLevel} onBack={back} />
      )}
    </div>
  );
}
