# EduTouch Vercel Deploy

## Required Environment Variables

Set these in Vercel Project Settings -> Environment Variables:

```txt
OPENAI_API_KEY=sk-proj-...
OPENAI_MODEL=gpt-5.2
DEFAULT_AI_CREDITS=50
KV_REST_API_URL=https://your-kv-url.upstash.io
KV_REST_API_TOKEN=your-kv-token
```

Do not set `ALLOW_IN_MEMORY_STORE=true` in production. It is local development only.

## What Is Real

- `/api/exams/generate` calls OpenAI Responses API and generates a new varied exam from the library.
- `/api/grade` calls OpenAI and grades answers with step-by-step feedback, wrong reasons, examples, and flashcards.
- `/api/ocr` uploads real image/PDF/Word data to OpenAI, then converts it into an exam.
- `/api/flashcards` calls OpenAI to create learning cards.
- `/api/library` returns the packaged exam-method library plus dynamic additions from KV.
- `/api/credits` stores per-client credits in KV.

## Exam Library

The base method/blueprint library is `data/exam-library.json`.
The concrete question/template bank is `data/question-bank.json`.

Together they contain:

- subjects for grades 1-12
- question type seeds
- concrete question templates by subject and grade
- answers/options/tables/diagram specs where relevant
- solving methods
- step-by-step method guides
- quick correctness checks
- memory tips

At runtime the app expands the seeds across grade levels and exam modes, then combines them with the concrete question bank. When OpenAI detects a genuinely new question type in generated/OCR content, it returns `libraryFindings`; the backend persists those additions to KV so future exam generation can use them.

To rebuild the concrete question bank:

```sh
node scripts/build-question-bank.js
```

## Local Development

```sh
copy .env.example .env
npm.cmd run build
npm.cmd start
```

For local-only testing without KV, set:

```txt
ALLOW_IN_MEMORY_STORE=true
```

Without `OPENAI_API_KEY`, AI endpoints intentionally fail with `CONFIG_MISSING`; there is no mock fallback.
