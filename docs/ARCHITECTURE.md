# Architecture

> Original design from May 2026. Since then the app moved to Postgres and Supabase Auth and gained more routes; the README describes the current state.

## High-level
A single Next.js app (frontend + API routes in one codebase). SQLite locally, Postgres in production (Phase 4+). All AI inference happens via API calls — no local models, no embeddings DB needed for v1.

## Folder structure
```
app/
  api/
    chat/route.ts
    transcribe/route.ts
    tts/route.ts
    vocab/route.ts
    vocab/[id]/review/route.ts
    vocab/due/route.ts
    vocab/extract/route.ts
    conversations/route.ts
    conversations/[id]/route.ts
  conversation/page.tsx
  vocabulary/page.tsx
  vocabulary/review/page.tsx
  lessons/page.tsx
  progress/page.tsx
  layout.tsx
  page.tsx
components/
  ui/              (shadcn-style primitives)
  chat/
  vocab/
  shared/
lib/
  ai/
    anthropic.ts
    openai.ts
    prompts/
      conversationSystemPrompt.ts
      correctionInstructions.ts
      vocabExtractionPrompt.ts
  srs/
    scheduler.ts
  db/
    client.ts        (Prisma client singleton)
  utils.ts
  cefr.ts
  store.ts           (Zustand)
prisma/
  schema.prisma
  migrations/
docs/
  PROJECT_PLAN.md
  ARCHITECTURE.md
public/
```

## Why these choices

### Next.js (App Router) over plain React + Express
One repo, one deploy, server components reduce client JS, API routes built-in.

### SQLite first, Postgres later
SQLite + Prisma gives zero-friction local dev. The schema migrates 1:1 to Postgres when we need real auth and multi-device sync (Phase 4).

### Anthropic for conversation, OpenAI for audio
Claude is best for nuanced language correction and pedagogy. Whisper is the de-facto STT standard. OpenAI's TTS is cheap and decent.

### FSRS over SM-2
FSRS is the modern algorithm — what new versions of Anki use. The `ts-fsrs` package is well-maintained and TS-native.

### Zustand over Redux/Context
Near-zero boilerplate, plays well with Server Components, enough for the cross-component state we need.

## Data flow: a single chat turn
1. User types → message appears in UI optimistically
2. POST `/api/chat` with `{conversationId, message, level}`
3. Route handler:
   a. Loads or creates conversation
   b. Loads conversation history from DB
   c. Builds system prompt via `buildSystemPrompt(level)`
   d. Streams `messages.create()` from Anthropic SDK
   e. As stream completes, parses correction block
   f. Persists both user msg and assistant msg to DB
4. Response streams back to client; UI updates incrementally
5. If corrections present, UI shows correction pill on the user's previous message

## Cost guardrails
- Default conversation model: `claude-opus-4-7` for quality (configurable to `claude-sonnet-4-6` or `claude-haiku-4-5` via env)
- `max_tokens: 600` on conversation responses
- Vocab extraction uses `claude-haiku-4-5`
- TTS audio cached per message hash (Phase 3 polish)

## The correction protocol
Claude is instructed to append a delimited block at the end of its reply when there are mistakes:
```
---CORRECTIONS---
[{"original":"...","corrected":"...","explanation":"..."}]
---END_CORRECTIONS---
```
The server splits the stream output on the delimiter so the user only sees the natural reply; corrections are persisted on the user's previous message.
