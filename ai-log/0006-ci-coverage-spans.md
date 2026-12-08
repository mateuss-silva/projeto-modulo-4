# 0006 — CI, Migrations, Cobertura e Spans por Expert

- **Data:** 2026-12-08
- **Ferramenta/Modelo:** Antigravity
- **Objetivo:** Fechar gaps de engenharia: workflow CI com docker-compose + integração real, migration Prisma, cobertura e spans granulares por expert.
- **Saída da IA:**
  - `.github/workflows/ci.yml`: sobe Postgres/Redis/Weaviate, roda `prisma migrate deploy`, `RUN_INTEGRATION=1 pnpm test`, `eval`, `web build` e publica artefato de cobertura.
  - `packages/db`: migration inicial `20261208000000_init` + `repository.int.spec.ts` (`RUN_INTEGRATION=1`).
  - `packages/observability` + `packages/agents` + `apps/worker`: `expertSpans` granulares (`expert`, `durationMs`, `findingsCount`, `status`).
- **Exemplo de trace gerado pelo `ReviewService`:**
```json
{
  "name": "review-pr",
  "durationMs": 412,
  "metadata": { "owner": "acme", "repo": "app", "prNumber": 9, "headSha": "cafe" },
  "output": { "findingsCount": 2 },
  "expertSpans": [
    { "expert": "security", "durationMs": 140, "findingsCount": 1, "status": "ok" },
    { "expert": "performance", "durationMs": 125, "findingsCount": 0, "status": "ok" },
    { "expert": "architecture", "durationMs": 132, "findingsCount": 1, "status": "ok" },
    { "expert": "tests", "durationMs": 118, "findingsCount": 0, "status": "ok" }
  ]
}
```
- **Validação:** `pnpm test` verde em todos os 6 pacotes (42 testes unitários passando; 3 testes de integração gated por `RUN_INTEGRATION=1`).
