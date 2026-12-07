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
