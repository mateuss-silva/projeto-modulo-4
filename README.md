# ReviewPilot

Revisor automático de Pull Requests com agentes experts (LangChain.js/LangGraph.js) e RAG com busca híbrida no Weaviate. Projeto de pós: *AI-Augmented Application Development*.

## Estrutura
```
apps/api        NestJS: webhooks GitHub, API do dashboard
apps/worker     Consome fila BullMQ e roda o grafo de agentes
apps/web        Dashboard Next.js
packages/agents Experts (Segurança, Performance, Arquitetura, Testes) + Juiz
packages/rag    Ingestão e busca híbrida no Weaviate
packages/shared Tipos compartilhados
specs/          Spec-driven development (spec → plan → tasks)
ai-log/         Histórico de uso de IA
.agents/        Skills (/new-spec, /implement-task, /review-self, /add-expert) e subagentes
infra/          Configs OTel/Tempo/Prometheus
```

## Rodando
Pré-requisitos: Node 20+, pnpm 9, Docker.
```bash
cp .env.example .env
pnpm install
pnpm infra:up
pnpm test
pnpm dev
npx smee -u https://smee.io/<canal> -t http://localhost:3000/webhooks/github
```

## Pipeline de integração local (Postgres + Redis + Weaviate)
```bash
pnpm infra:up
pnpm --filter @reviewpilot/db generate
DATABASE_URL=postgresql://rp:rp@localhost:5432/reviewpilot pnpm --filter @reviewpilot/db exec prisma migrate deploy
DATABASE_URL=postgresql://rp:rp@localhost:5432/reviewpilot RUN_INTEGRATION=1 pnpm test
pnpm --filter @reviewpilot/agents test -- --coverage
pnpm --filter @reviewpilot/agents eval
```

## Secrets no CI (GitHub Actions)
- Nunca commite `.env` ou arquivos `*.pem` (já ignorados no `.gitignore`).
- O CI roda 100% offline usando `HashEmbedder` e `FakeLlm`.
- Para rodar evals reais ou traces no CI, cadastre em **Settings → Secrets and variables → Actions**: `OPENAI_API_KEY`, `LANGFUSE_PUBLIC_KEY` e `LANGFUSE_SECRET_KEY`.
