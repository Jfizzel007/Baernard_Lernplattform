"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, MessageSquare, Volume2, VolumeX, Waves } from "lucide-react";
import { ChatInput } from "@/components/chat/ChatInput";
import { ChatMessageBubble, type ChatMessageView } from "@/components/chat/ChatMessageBubble";
import { ConversationSidebar } from "@/components/chat/ConversationSidebar";
import { TopicPicker } from "@/components/chat/TopicPicker";
import { SpeakingMode } from "./SpeakingMode";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { useUserStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { CEFR_LEVEL_COLORS } from "@/lib/cefr";
import { cn } from "@/lib/utils";
import type { ParsedCorrection } from "@/lib/ai/prompts/correctionInstructions";

interface PersistedMessage {
  id: string;
  role: string;
  content: string;
  corrections: string | null;
  createdAt: string;
}

interface ConversationDetail {
  id: string;
  cefrLevel: string;
  topic: string | null;
  messages: PersistedMessage[];
}

export default function ConversationClient() {
  const cefrLevel = useUserStore((s) => s.cefrLevel);
  const ttsEnabled = useUserStore((s) => s.ttsEnabled);
  const setTtsEnabled = useUserStore((s) => s.setTtsEnabled);
  const ttsVoice = useUserStore((s) => s.ttsVoice);
  const ttsAccent = useUserStore((s) => s.ttsAccent);
  const ttsSpeed = useUserStore((s) => s.ttsSpeed);
  const hydrated = useUserStore((s) => s.hydrated);
  const t = useT();

  const [activeId, setActiveId] = useState<string | null>(null);
  const [topic, setTopic] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(true);
  const [messages, setMessages] = useState<ChatMessageView[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [loadingDetail, setLoadingDetail] = useState(false);
  // Bump to re-run the load effect for the current activeId.
  const [reloadTick, setReloadTick] = useState(0);
  const [speakingModeOpen, setSpeakingModeOpen] = useState(false);
  // Speaking mode handles its own TTS playback, so suppress the inline auto-play
  // while the modal is open to avoid doubled audio.
  const speakingModeOpenRef = useRef(false);
  useEffect(() => {
    speakingModeOpenRef.current = speakingModeOpen;
  }, [speakingModeOpen]);
  // Read ttsEnabled via a ref at the moment the assistant stream completes.
  // The previous closure-captured value let an "off" toggle done mid-stream
  // miss its own message — the snapshot from when send() started was still
  // true, so playback fired at the end despite the user toggling off.
  const ttsEnabledRef = useRef(true);
  useEffect(() => {
    ttsEnabledRef.current = ttsEnabled;
  }, [ttsEnabled]);
  // The currently-playing chat TTS audio element. Kept in a ref so we can
  // hard-stop it when speaking mode opens — without this, the chat playback
  // and the speaking-mode playback ran in parallel and the user heard a slight
  // echo on the first speaking-mode entry.
  const currentChatAudioRef = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    if (speakingModeOpen && currentChatAudioRef.current) {
      currentChatAudioRef.current.pause();
      currentChatAudioRef.current = null;
    }
  }, [speakingModeOpen]);
  // Bumped whenever the user leaves the current thread (sidebar switch, new
  // chat, unmount). send() snapshots it and ignores the rest of its stream
  // once it moved, so a reply still streaming for conversation A can't
  // overwrite B's last assistant message / corrections or yank the view
  // back to A. The stream is still drained so the server persists A's turn.
  const conversationEpochRef = useRef(0);
  const leaveThread = () => {
    conversationEpochRef.current += 1;
  };
  // Mirror of activeId so a stale stream can tell, when it finishes, whether
  // the user has come back to its thread.
  const activeIdRef = useRef<string | null>(null);
  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);
  // False after unmount so a TTS fetch still in flight doesn't start playing
  // on whatever page the user navigated to.
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      conversationEpochRef.current += 1;
      currentChatAudioRef.current?.pause();
      currentChatAudioRef.current = null;
    };
  }, []);

  const scrollRef = useRef<HTMLDivElement>(null);
  const autoScrollRef = useRef(true);
  const lastUserMessageRef = useRef<string | null>(null);
  // Cache of synthesized speech keyed by `${voice}::${text}` — avoids paying
  // for and waiting on /api/tts when the same message is replayed.
  const ttsCacheRef = useRef<Map<string, string>>(new Map());
  const { toast } = useToast();

  // Revoke every cached blob URL when the conversation page unmounts. We
  // intentionally don't revoke after each playback so that replays stay free.
  useEffect(() => {
    const cache = ttsCacheRef.current;
    return () => {
      for (const url of cache.values()) URL.revokeObjectURL(url);
      cache.clear();
    };
  }, []);

  const scrollToBottom = useCallback(() => {
    if (autoScrollRef.current && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
      autoScrollRef.current = distance < 80;
    };
    el.addEventListener("scroll", onScroll);
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  // Load conversation when active id changes. A `cancelled` flag prevents the
  // in-flight response of a previous conversation from clobbering the state of
  // the one the user just switched to (or from briefly clearing loading state
  // for a conversation that's no longer active).
  useEffect(() => {
    if (!activeId) return;
    let cancelled = false;
    setLoadingDetail(true);
    fetch(`/api/conversations/${activeId}`)
      .then((r) => r.json())
      .then((d: { conversation: ConversationDetail }) => {
        if (cancelled) return;
        const conv = d.conversation;
        setTopic(conv.topic);
        setPickerOpen(false);
        setMessages(
          conv.messages.map((m) => ({
            id: m.id,
            role: m.role === "assistant" ? "assistant" : "user",
            content: m.content,
            corrections: m.corrections ? safeParse(m.corrections) : null,
          }))
        );
      })
      .catch(() => {
        if (!cancelled) setError(t.conversation.loadFailed);
      })
      .finally(() => {
        if (!cancelled) setLoadingDetail(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeId, reloadTick]);

  const handleStartTopic = (t: string | null) => {
    leaveThread();
    setTopic(t);
    setPickerOpen(false);
    setActiveId(null);
    setMessages([]);
  };

  const handleNew = () => {
    leaveThread();
    setActiveId(null);
    setMessages([]);
    setTopic(null);
    setPickerOpen(true);
    setError(null);
  };

  // Resolves true once the reply finished, false on error (SpeakingMode uses
  // this to leave its "thinking" state).
  const send = async (text: string): Promise<boolean> => {
    const epoch = conversationEpochRef.current;
    const isCurrent = () => conversationEpochRef.current === epoch;
    setError(null);
    lastUserMessageRef.current = text;

    setMessages((prev) => [
      ...prev,
      { role: "user", content: text },
      { role: "assistant", content: "", pending: true },
    ]);
    setPending(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          conversationId: activeId,
          message: text,
          level: cefrLevel,
          topic,
        }),
      });
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error ?? `HTTP ${res.status}`);
      }

      let conversationIdLocal = activeId;
      let assistantText = "";
      let corrections: ParsedCorrection[] | null = null;

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      // simple SSE-style parser: split on blank lines
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let idx;
        while ((idx = buffer.indexOf("\n\n")) !== -1) {
          const raw = buffer.slice(0, idx);
          buffer = buffer.slice(idx + 2);
          const lines = raw.split("\n");
          let event = "message";
          let data = "";
          for (const line of lines) {
            if (line.startsWith("event:")) event = line.slice(6).trim();
            else if (line.startsWith("data:")) data = line.slice(5).trim();
          }
          if (!data) continue;
          let payload: unknown;
          try {
            payload = JSON.parse(data);
          } catch {
            continue;
          }
          if (event === "meta") {
            const p = payload as { conversationId: string };
            conversationIdLocal = p.conversationId;
          } else if (event === "delta") {
            const p = payload as { text: string };
            assistantText += p.text;
            if (!isCurrent()) continue;
            setMessages((prev) => {
              const next = [...prev];
              const last = next[next.length - 1];
              if (last && last.role === "assistant") {
                next[next.length - 1] = {
                  ...last,
                  content: assistantText,
                  pending: false,
                };
              }
              return next;
            });
          } else if (event === "done") {
            const p = payload as { corrections: ParsedCorrection[] | null; reply: string };
            corrections = p.corrections;
            // make sure final text matches what server persisted
            assistantText = p.reply;
            if (!isCurrent()) continue;
            setMessages((prev) => {
              const next = [...prev];
              // patch last assistant message
              for (let i = next.length - 1; i >= 0; i--) {
                if (next[i].role === "assistant") {
                  next[i] = { ...next[i], content: p.reply, pending: false };
                  break;
                }
              }
              // patch the user message before it with corrections
              for (let i = next.length - 1; i >= 0; i--) {
                if (next[i].role === "user") {
                  next[i] = { ...next[i], corrections };
                  break;
                }
              }
              return next;
            });
          } else if (event === "error") {
            const p = payload as { message: string };
            throw new Error(p.message);
          }
        }
      }

      if (isCurrent() && conversationIdLocal && conversationIdLocal !== activeId) {
        setActiveId(conversationIdLocal);
      } else if (!isCurrent() && conversationIdLocal && activeIdRef.current === conversationIdLocal) {
        // User left this thread mid-stream and came back: its reload ran before
        // the server persisted this turn (only done at stream end) → reload so
        // the saved turn shows up. Never touches a different thread's view.
        setReloadTick((n) => n + 1);
      }
      setRefreshKey((k) => k + 1);

      if (isCurrent() && ttsEnabledRef.current && assistantText && !speakingModeOpenRef.current) {
        playTts(assistantText).catch(() => {
          /* swallow */
        });
      }
      return true;
    } catch (err) {
      // Stream of a thread the user already left — nothing to show in this one.
      if (!isCurrent()) return false;
      const raw = err instanceof Error ? err.message : String(err);
      // Map BYOK-missing error codes to friendly i18n strings so the user
      // sees "Anthropic-Schlüssel fehlt" instead of "missing_anthropic_key".
      const message =
        raw === "missing_anthropic_key"
          ? t.apiKey.toastMissingAnthropic
          : raw === "missing_openai_key"
            ? t.apiKey.toastMissingOpenai
            : raw;
      setError(message);
      // remove the optimistic assistant placeholder
      setMessages((prev) => {
        const trimmed = [...prev];
        if (trimmed.length && trimmed[trimmed.length - 1].pending) trimmed.pop();
        return trimmed;
      });
      return false;
    } finally {
      setPending(false);
    }
  };

  const playTts = async (text: string) => {
    // Accent + speed change the synthesized audio server-side, so they're part
    // of the cache key — otherwise a UK/0.75× pick would serve a stale US/1.0×
    // blob (and vice-versa). Matches what SpeakingMode + the lessons send.
    const cacheKey = `${ttsVoice}::${ttsAccent}::${ttsSpeed}::${text}`;
    try {
      let url = ttsCacheRef.current.get(cacheKey);
      if (!url) {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ text, voice: ttsVoice, accent: ttsAccent, speed: ttsSpeed }),
        });
        if (!res.ok) throw new Error("TTS failed");
        const blob = await res.blob();
        url = URL.createObjectURL(blob);
        const cache = ttsCacheRef.current;
        cache.set(cacheKey, url);
        // LRU-cap at 30 entries. Map preserves insertion order, so the oldest
        // is at the front. Revoke it before dropping to free the blob.
        if (cache.size > 30) {
          const oldestKey = cache.keys().next().value;
          if (oldestKey) {
            const oldestUrl = cache.get(oldestKey);
            if (oldestUrl) URL.revokeObjectURL(oldestUrl);
            cache.delete(oldestKey);
          }
        }
      }
      if (!mountedRef.current) return;
      // Stop whatever is still playing (autoplay or an earlier speaker click)
      // — otherwise two voices overlap.
      currentChatAudioRef.current?.pause();
      const audio = new Audio(url);
      // Track so we can hard-stop on speaking-mode open. onended clears the ref
      // automatically so a finished playback doesn't get re-paused later.
      currentChatAudioRef.current = audio;
      audio.onended = () => {
        if (currentChatAudioRef.current === audio) currentChatAudioRef.current = null;
      };
      void audio.play();
    } catch (err) {
      toast({
        variant: "error",
        title: t.conversation.audioFailed,
        description: err instanceof Error ? err.message : String(err),
      });
    }
  };

  const retry = () => {
    if (lastUserMessageRef.current) {
      // Remove the failed turn (it'll be re-added by send()): a partial reply
      // from a mid-stream error is not `pending`, so it survived the catch —
      // drop it AND the user message before it, else the user bubble doubles.
      setMessages((prev) => {
        const next = [...prev];
        if (next.length && next[next.length - 1].role === "assistant") next.pop();
        if (next.length && next[next.length - 1].role === "user") next.pop();
        return next;
      });
      void send(lastUserMessageRef.current);
    }
  };

  if (!hydrated) {
    return (
      <div className="grid min-h-[60vh] place-items-center text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[260px_1fr]">
      <div className="lg:h-[calc(100vh-7rem)]">
        <ConversationSidebar
          activeId={activeId}
          onSelect={(id) => {
            if (id !== activeId) leaveThread();
            setActiveId(id);
            setError(null);
          }}
          refreshKey={refreshKey}
          onNew={handleNew}
        />
      </div>

      <div className="flex flex-col gap-3 lg:h-[calc(100vh-7rem)]">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card/50 px-4 py-2 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">{t.conversation.headerTitle}</span>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-xs font-semibold",
                CEFR_LEVEL_COLORS[cefrLevel]
              )}
            >
              {cefrLevel}
            </span>
            {topic && (
              <span className="text-xs text-muted-foreground">· {topic}</span>
            )}
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSpeakingModeOpen(true)}
              className="gap-1.5"
              aria-label={t.conversation.speakingMode.open}
            >
              <Waves className="h-4 w-4 text-primary" />
              <span className="text-xs">{t.conversation.speakingMode.open}</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setTtsEnabled(!ttsEnabled)}
              className="gap-1.5"
            >
              {ttsEnabled ? (
                <Volume2 className="h-4 w-4 text-primary" />
              ) : (
                <VolumeX className="h-4 w-4" />
              )}
              <span className="text-xs">
                {ttsEnabled ? t.conversation.autoplayOn : t.conversation.autoplayOff}
              </span>
            </Button>
          </div>
        </div>

        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto rounded-xl border bg-background/30 p-4"
        >
          {loadingDetail ? (
            <div className="space-y-3">
              <Skeleton className="h-12 w-2/3" />
              <Skeleton className="ml-auto h-12 w-1/2" />
              <Skeleton className="h-16 w-3/4" />
            </div>
          ) : pickerOpen && messages.length === 0 ? (
            <TopicPicker level={cefrLevel} onStart={handleStartTopic} />
          ) : messages.length === 0 ? (
            <div className="flex h-full items-center justify-center text-center text-sm text-muted-foreground">
              {t.conversation.sayHello}
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {messages.map((m, i) => (
                <ChatMessageBubble
                  key={m.id ?? `${m.role}-${i}`}
                  message={m}
                  level={cefrLevel}
                  onPlayAudio={m.role === "assistant" ? playTts : undefined}
                />
              ))}
            </div>
          )}
        </div>

        {error && (
          <div className="flex items-center justify-between rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-2 text-sm text-destructive">
            <span>{error}</span>
            <Button size="sm" variant="outline" onClick={retry}>
              {t.common.retry}
            </Button>
          </div>
        )}

        <ChatInput onSend={send} disabled={pending} pending={pending} />
      </div>

      <SpeakingMode
        open={speakingModeOpen}
        onClose={() => setSpeakingModeOpen(false)}
        messages={messages}
        send={send}
        pending={pending}
      />
    </div>
  );
}

function safeParse(raw: string): ParsedCorrection[] | null {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed.filter(
      (x) =>
        x &&
        typeof x.original === "string" &&
        typeof x.corrected === "string" &&
        typeof x.explanation === "string"
    );
  } catch {
    return null;
  }
}
