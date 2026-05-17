# Bärnard – Project Memory

## What this is
Bärnard (formerly FluentPath; package name and domain `baernard`) is a personal English learning web app for one user (the developer/owner), covering CEFR levels A1 to C2. It blends:
- AI-powered conversation practice (Claude API)
- Spaced-repetition vocabulary training
- Audio practice (Whisper STT + TTS)
- Structured CEFR-aligned lessons

The app is built incrementally in 5 phases. See `docs/PROJECT_PLAN.md` for the active plan.

## Tech stack
- **Framework:** Next.js 15 (App Router) + TypeScript
- **Styling:** Tailwind CSS + shadcn/ui
- **Database:** SQLite via Prisma (local dev), upgrade path to Postgres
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
- Environment variables: never commit `.env.local`. Always update `.env.local.example` when adding a new var.
- Errors are surfaced to the UI as user-friendly messages, never raw stack traces.
- Every new feature ships with at least one happy-path test (Vitest).

## Always-do rules
1. **Before coding a phase:** read `docs/PROJECT_PLAN.md` for that phase's checklist and acceptance criteria.
2. **Before introducing a new dependency:** justify it briefly in chat ("X because Y"). Prefer std lib / existing deps.
3. **Database changes:** always via Prisma migrations (`npx prisma migrate dev --name <name>`). Never edit SQL directly.
4. **Long files:** keep modules under ~300 lines. Split if larger.
5. **AI prompts** (system prompts, instructions to Claude/OpenAI) live in `lib/ai/prompts/` as exported constants — never hardcoded in route handlers.
6. **Update the checkboxes** in `docs/PROJECT_PLAN.md` as you complete tasks.

## Never-do rules
- Don't add authentication before Phase 4. Single-user local app until then.
- Don't use `localStorage` for things that should be in the DB (vocabulary, progress).
- Don't generate exercise content at build time — it's all AI-generated on demand.
- Don't bypass Prisma with raw SQL unless absolutely necessary (and document why).

## Reference docs
- Architecture details: `@docs/ARCHITECTURE.md`
- Phased plan: `@docs/PROJECT_PLAN.md`
- CEFR implementation spec: `@docs/CEFR_SPEC.md`

## Useful commands
- `npm run dev` – local dev server
- `npx prisma studio` – DB browser
- `npx prisma migrate dev --name <name>` – schema migration
- `npm run test` – run tests
- `npm run build` – production build
