# 0002 — Scaffold + Spec 001

- **Data:** 2026-12-07
- **Ferramenta/Modelo:** Antigravity (Claude Opus)
- **Objetivo:** Monorepo, infra docker-compose, skills customizadas e ingestão de webhook.
- **Saída da IA:** Estrutura pnpm/turbo, compose (Postgres, Redis, Weaviate, OTel, Tempo, Prometheus, Grafana), spec/plan/tasks 001, código e testes do webhook.
- **Aceito:** Separar lógica pura (assinatura, filtro) do controller para testabilidade.
- **Rejeitado/alterado:**
  - `packageManager` pnpm 9 → 12 (versão instalada); pnpm 12 bloqueia build scripts → `allowBuilds` explícito em `pnpm-workspace.yaml` (swc, esbuild, msgpackr).
  - **Bug encontrado:** o código gerado importava tipos de `express` sem `@types/express`. Os testes passavam porque Vitest+SWC não faz typecheck; só o `ts-node` falhou. Correção: adicionada a dependência e `tsc --noEmit` antes do `vitest` no script de teste.
- **Validação:** `pnpm test` → 3 arquivos, 14/14 testes verdes + typecheck. Smoke real: API + Redis (docker compose) — webhook assinado → `202 {queued:true, jobId:"acme/app#9@cafe"}` e job presente em `bull:review-pr:*`; assinatura inválida → `401`.
- **Aprendizado:** testes verdes ≠ código correto; typecheck precisa fazer parte da suíte quando o transpiler remove tipos.
