# Bärnard – Project Plan

> Original phase plan from May 2026, kept to show how the project started. Auth, multi-user support and deployment were built afterwards; the README describes the current state.

This is the master plan. Work phase-by-phase. Within a phase, work top-to-bottom. Tick `[ ]` → `[x]` as you finish each task. Don't skip ahead — each phase builds on the previous one.

**Owner:** Jfizzel007
**Target user:** Solo learner (the owner) progressing from A1 to C2
**Definition of "done" for the whole project:** All 5 phases complete, deployed to Vercel, used daily for at least 2 weeks.

---

## Phase 0 — Foundation Setup
**Goal:** Empty Next.js app deployed and running locally + on Vercel. No features yet.

**Why this phase exists:** A working deployment pipeline from day one prevents the classic "it works on my machine but I never shipped it" failure.

### Tasks
- [x] Initialize Next.js 15 project with TypeScript, Tailwind, App Router
- [x] Install and configure shadcn/ui-style primitives
- [x] Install Prisma + SQLite, run `npx prisma init --datasource-provider sqlite`
- [x] Define minimal Prisma schema (singleton "me" user)
- [x] Run first migration; seed the singleton user
- [x] Install AI SDKs: `@anthropic-ai/sdk`, `openai`
- [x] Install Zustand: `zustand`
- [x] Set up Vitest + React Testing Library
- [x] Create `env.example` with all expected vars
- [x] Add `lib/ai/anthropic.ts` and `lib/ai/openai.ts`
- [x] Build basic app shell: top nav with placeholders for "Conversation", "Vocabulary", "Lessons", "Progress"
- [x] Set CEFR level toggle in nav (Zustand: `useUserStore`)
- [x] Write a smoke test that renders the home page
- [ ] Push to GitHub
- [ ] Deploy to Vercel; confirm production build works
- [x] Document setup in `README.md`

### Acceptance criteria
- [x] `npm run dev` starts the app at `localhost:3000`
- [x] Home page shows app shell with all nav placeholders
- [x] CEFR level switcher works (state persists in Zustand)
- [ ] Vercel preview URL loads the deployed version
- [x] `npm run test` passes (≥ 1 test)

---

## Phase 1 — AI Conversation Partner (THE MVP)
**Goal:** A chat interface where the user types in English at their CEFR level, Claude responds at that level, gently corrects mistakes, and asks follow-up questions.

### Tasks

#### Backend
- [x] Define Prisma model: `Conversation` and `Message`
- [x] Migrate DB
- [x] Create `lib/ai/prompts/conversationSystemPrompt.ts`
- [x] Create `lib/ai/prompts/correctionInstructions.ts`
- [x] Build `app/api/chat/route.ts` — streams Claude responses, parses corrections
- [x] Persist user message and assistant response in DB after each turn
- [x] Endpoint `app/api/conversations/route.ts`
- [x] Endpoint `app/api/conversations/[id]/route.ts`

#### Frontend
- [x] Build `app/conversation/page.tsx`
- [x] Components: `ChatMessageBubble`, `ChatInput`, `CorrectionPopover`, `ConversationSidebar`
- [x] Streaming chat (hand-rolled `ReadableStream`)
- [x] Correction pill below user messages with popover
- [x] "New conversation" button with topic picker
- [x] Auto-scroll to bottom on new messages

#### Polish
- [x] Loading skeleton while Claude is thinking
- [x] Error state with retry button
- [x] Token-usage tracker shown subtly
- [x] Tests: correction parser

### Acceptance criteria
- [x] User can pick CEFR level → start a conversation → see Claude respond at that level
- [x] Mistakes in user input result in inline correction suggestions
- [x] Conversations persist across page reloads
- [x] Streaming works (text appears word by word)

---

## Phase 2 — Vocabulary with Spaced Repetition
**Goal:** Save words from conversations, review them daily with FSRS.

### Tasks

#### Backend
- [x] Prisma models: `VocabCard`, `ReviewLog`
- [x] Migrate DB
- [x] Install `ts-fsrs`
- [x] `lib/srs/scheduler.ts` — `scheduleNext(card, rating)`
- [x] `lib/ai/prompts/vocabExtractionPrompt.ts`
- [x] API: `POST /api/vocab` (manual or extracted save)
- [x] API: `GET /api/vocab/due` (cards due today)
- [x] API: `POST /api/vocab/:id/review`

#### Frontend
- [x] In chat: select word → "Save to vocab" popover
- [x] After saving, toast with translation/definition
- [x] `app/vocabulary/page.tsx` — list, filter by level
- [x] `app/vocabulary/review/page.tsx` — daily review session
- [x] Flashcard component: rate Again/Hard/Good/Easy
- [x] Progress bar
- [x] Empty states

### Acceptance criteria
- [x] Saving a word from chat creates a card with valid translation/definition
- [x] Daily review session presents only due cards
- [x] Rating a card updates next review date appropriately

---

## Phase 3 — Audio (Speaking Practice)
**Goal:** Real spoken conversation practice. User speaks, Whisper transcribes, Claude responds, TTS speaks back.

### Tasks
- [x] `app/api/transcribe/route.ts` — accepts audio blob, calls OpenAI Whisper
- [x] `app/api/tts/route.ts` — accepts text, returns audio blob
- [x] In conversation page: microphone button, MediaRecorder API, fills chat input
- [x] Auto-play TTS for assistant messages (toggleable)
- [x] Full-screen "speaking mode"
- [x] Pronunciation hint
- [x] Cache TTS audio per message

### Acceptance criteria
- [x] User can dictate messages with mic
- [x] User can hear assistant messages

---

## Phase 4 — Structured Curriculum + Auth
*(Deferred — see Phase 4 in the original brief.)*

---

## Phase 5 — Polish & Optimize
*(Deferred.)*

---

## Working agreement (between human and Claude Code)
1. At the start of each phase, Claude Code summarizes what it'll do and asks for go-ahead.
2. Claude Code commits to git after each meaningful task is complete (small, focused commits).
3. After each phase, Claude Code writes a short retrospective in `docs/retro/phase-N.md`.
4. If a task is genuinely blocked (missing API key, ambiguous spec), Claude Code asks rather than guesses.
5. Claude Code uses `ultrathink` for non-trivial design decisions.
