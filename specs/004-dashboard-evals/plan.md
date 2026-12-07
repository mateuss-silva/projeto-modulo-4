# Plan 004

- `packages/agents/evals/`: `metrics.ts` (puro), `golden.ts` (dataset), `run-evals.ts` (CLI).
- `apps/web`: Next.js 15 + React 19 + Tailwind CSS (ou CSS limpo em `globals.css` para manter zero atrito de build), página server/client consumindo `NEXT_PUBLIC_API_URL ?? 'http://localhost:3000'`.
