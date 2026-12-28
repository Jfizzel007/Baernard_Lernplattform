# Bärnard – Project Memory

## What this is
Bärnard (formerly FluentPath; package name and domain `baernard`) is a personal English learning web app (invite-only, multi-user), covering CEFR levels A1 to C2. It blends:
- AI-powered conversation practice (Claude API)
- Spaced-repetition vocabulary training
- Audio practice (Whisper STT + TTS)
- Structured CEFR-aligned lessons

`docs/PROJECT_PLAN.md` holds the original phase plan; the README describes the current state.

## Tech stack
- **Framework:** Next.js 15 (App Router) + TypeScript
- **Styling:** Tailwind CSS + shadcn/ui
- **Database:** Postgres on Supabase via Prisma, Supabase Auth
- **AI:** Anthropic SDK (`@anthropic-ai/sdk`) for conversation/feedback, OpenAI SDK for Whisper STT and TTS
- **Spaced repetition:** `ts-fsrs` package (FSRS algorithm)
- **Deployment:** Vercel
- **State:** React state + Zustand for cross-component stores. No Redux.

## Always-true conventions
- TypeScript strict mode. No `any` unless commented why.
- Components go in `components/` (PascalCase). Pages in `app/`. Server logic in `lib/` or API routes.
- API routes live under `app/api/` and use Next.js Route Handlers.
- Use Server Components by default; opt into Client Components with `"use client"` only when needed.
- Tailwind for all styling. No inline styles, no separate CSS files except `globals.css`.
- Use shadcn/ui primitives — install them via CLI, don't reinvent.
- All AI calls go through `lib/ai/` modules, never inline in components.
- Environment variables: never commit `.env.local`. Always update `env.example` when adding a new var.
- Errors are surfaced to the UI as user-friendly messages, never raw stack traces.
- Every new feature ships with at least one happy-path test (Vitest).

## Always-do rules
1. **Before coding a phase:** read `docs/PROJECT_PLAN.md` for that phase's checklist and acceptance criteria.
2. **Before introducing a new dependency:** justify it briefly in chat ("X because Y"). Prefer std lib / existing deps.
3. **Database changes:** always via Prisma migrations. Run `npx prisma migrate dev --name <name>` only against a local or throwaway database, because it may offer to reset it. Production gets `npx prisma migrate deploy`.
4. **Long files:** keep modules under ~300 lines. Split if larger.
5. **AI prompts** (system prompts, instructions to Claude/OpenAI) live in `lib/ai/prompts/` as exported constants — never hardcoded in route handlers.
6. **Update the checkboxes** in `docs/PROJECT_PLAN.md` as you complete tasks.

## Never-do rules
- Never read data without scoping the query to the signed-in user (`requireUser()`).
- Don't use `localStorage` for things that should be in the DB (vocabulary, progress).
- Don't generate exercise content at build time — it's all AI-generated on demand.
- Don't bypass Prisma with raw SQL unless absolutely necessary (and document why).

## Reference docs
- Architecture details: `@docs/ARCHITECTURE.md`
- Phased plan: `@docs/PROJECT_PLAN.md`
- CEFR syllabus per level: `lib/cefrSyllabus.ts`

## Useful commands
- `npm run dev` – local dev server
- `npx prisma studio` – DB browser
- `npx prisma migrate dev --name <name>` – new migration (local database only)
- `npm run test` – run tests
- `npm run build` – production build
