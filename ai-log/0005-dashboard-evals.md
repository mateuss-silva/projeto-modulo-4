# 0005 — Dashboard Next.js e Evals (Spec 004)

- **Data:** 2026-12-07
- **Ferramenta/Modelo:** Antigravity
- **Objetivo:** Criar suíte de evals (`packages/agents/evals/`) e dashboard web (`apps/web`).
- **Saída da IA:**
  - `packages/agents/evals/`: `metrics.ts` (`evaluateFindings` com precision/recall/F1), `golden.ts` (dataset), `run-evals.ts` (modo offline fake e modo OpenAI).
  - `apps/web`: Next.js 15 App Router listando reviews, métricas por severidade e botões 👍/👎 conectados ao endpoint de feedback.
- **Validação:** `pnpm test` verde em todos os pacotes (42 testes unitários), `pnpm --filter @reviewpilot/agents eval` (`precision=1.00 recall=1.00`), e `pnpm --filter @reviewpilot/web build` concluído sem erros.
