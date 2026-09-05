# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — Next.js dev server for UI work (http://localhost:3000). Does NOT serve the translation API.
- `npm run build:static` — static export of the UI to `out/` (`NEXT_STATIC_EXPORT=true`). The container serves this.
- `npm start` / `npm run server` — run the Express backend (`server/index.js`); serves `out/` + the API.
- `npm run lint` — ESLint (`next/core-web-vitals`).

There is no automated test suite; verification is done by running the container and exercising the API (see `REFACTOR_NOTES.md`). UI type checking happens as part of `next build`.

## Architecture

Two pieces, one container:

1. **Frontend** (`src/`, Next.js App Router + TypeScript + Tailwind) — a single page (`src/components/TranslatorInterface.tsx`) built as a **static export** (`out/`). It has no LLM-config UI; it POSTs `{ text, mode, sourceLang, targetLang? }` to `/api/translate`. Mode tabs come from `MODES` in `src/types/translator.ts`; `src/lib/diff.ts` is a dependency-free word/CJK-character LCS diff used for the "Show changes" view in the rewriting modes. There is **no** Next.js API route.
2. **Backend** (`server/`, Node + Express) — the container entrypoint. Statically serves `out/` and owns all upstream communication. The upstream URL/key/model come **only from environment variables**.
   - `server/modes.js` — the mode registry: per-mode system prompt, temperature and whether a `targetLang` is required (`translate` yes; `proofread` / `polish` / `declaudify` no — they keep the input language unless a target is given). **The only place prompts live.**
   - `server/config.js` — env-var config (+ redacted `safeSummary()` for logs; the key is never logged).
   - `server/db.js` — SQLite (`better-sqlite3`) persistence: one row per request with `mode`, `status` (`queued→processing→done/error`), `result`, `error`, `attempts` (upstream tries incl. retries), `chunks`, timestamps. The `mode` column is added by an idempotent `ALTER TABLE` migration on startup (older DBs default existing rows to `translate`).
   - `server/translate.js` — `buildMessages(text, {mode, sourceLang, targetLang})`, `languageName`, ctx-derived **chunking** of long text (sequential per job, identical for every mode), the upstream `POST /v1/chat/completions` call, and per-request timeout + retry/backoff. `processText` is the entry point; `translateText` is a translate-mode alias.
   - `server/queue.js` — in-memory FIFO + worker pool bounded by `WORKER_CONCURRENCY`, reject-on-full at `QUEUE_MAX_SIZE`, adaptive concurrency down-scaling on HTTP 429, and startup recovery of pending jobs.
   - `server/index.js` — Express routes: `POST /api/translate` (sync, `mode` in body), `POST /api/translate/async`, per-mode aliases `POST /api/{proofread,polish,declaudify}[/async]`, `GET /api/translate/:id`, `GET /healthz`, `GET /api/stats`, `GET /api/languages`, `GET /api/modes` + static/SPA serving. Sync responses return the text as both `translatedText` (legacy) and `result`.

Because chunks within a job are translated sequentially, concurrent upstream calls never exceed `WORKER_CONCURRENCY` (kept ≤ the upstream `parallel` limit).

## Deployment

**Single Docker container** — no docker-compose, no GitHub Pages. The multi-stage `Dockerfile`: stage 1 builds the static UI, stage 2 compiles the server deps (`better-sqlite3` needs python3/make/g++ on alpine), stage 3 is a slim runtime running `node server/index.js`. SQLite lives on a `/data` volume. `healthcheck.js` hits `/healthz`. Config and the exact `docker build`/`docker run` are in `README.md`; design rationale and tuning defaults are in `REFACTOR_NOTES.md`.

> `TRANSLATE_CTX_SIZE` defaults to `4096` — the reference upstream's real available context (its `/v1/models` advertises `n_ctx=4096`, despite the goal stating 32768). Set it to your upstream's real context.

## Adding a mode

Add an entry to `MODES` in `server/modes.js` (prompt, temperature, `needsTargetLang`) and a matching entry to `MODES` in `src/types/translator.ts` (tab label, button text). If it should have a path alias, add it to the loop in `server/index.js`. Nothing else needs to change: chunking, queueing, persistence and the diff view are mode-agnostic.

## Adding a language

Language codes are duplicated in two places that must stay in sync: `DEFAULT_LANGUAGES` in `src/types/translator.ts` (UI dropdown) and the `LANGUAGE_NAMES` map + `SUPPORTED_LANGS` set in `server/` (`translate.js` / `index.js`, used to build the prompt and validate requests).
