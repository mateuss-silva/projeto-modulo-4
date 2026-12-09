# 🤖 ReviewPilot — AI-Augmented PR Reviewer

[![CI](https://github.com/mateuss-silva/projeto-modulo-4/actions/workflows/ci.yml/badge.svg)](https://github.com/mateuss-silva/projeto-modulo-4/actions/workflows/ci.yml)

**ReviewPilot** é um revisor automático de Pull Requests construído com **LangChain.js + LangGraph.js** (orquestração multi-agente com 4 experts + agente Juiz) e **RAG com busca híbrida no Weaviate** (BM25 + vetorial) sobre guidelines do time e histórico de feedbacks (👍/👎).

Projeto desenvolvido para a disciplina **AI-Augmented Application Development**, aplicando IA tanto no **produto final** quanto em **todo o ciclo de engenharia de software** (especificação, implementação orientada a testes, refatoração, revisão e observabilidade).

---

## 🧠 Arquitetura do Produto

```mermaid
flowchart LR
  GH["GitHub PR (Webhook)"] --> API["NestJS API"]
  API --> Q["BullMQ / Redis"]
  Q --> W["Review Worker"]
  W --> G["LangGraph.js Orquestrador"]
  G --> S["Expert Segurança"] & P["Expert Performance"] & A["Expert Arquitetura"] & T["Expert Testes"]
  S & P & A & T --> J["Agente Juiz (anti-alucinação / dedup)"]
  S & P & A & T <--> WV[("Weaviate (Híbrido: Guideline + ReviewExample)")]
  J --> GH
  W --> PG[("Postgres / Prisma")]
  W --> OBS["OTel + Pino + Langfuse (expertSpans)"]
  DASH["Next.js Dashboard"] --> API
  FB["Reações 👍/👎"] --> API --> WV
```

### Inteligência & Agentes Customizados
- **Orquestração LangGraph.js (`packages/agents`)**: fluxo `route → run_experts (paralelo) → judge`, filtrando lockfiles, arquivos removidos e diffs > 400 linhas para controle de custo/latência.
- **4 Experts Especializados**: `security` (OWASP/segredos/SQLi), `performance` (N+1/loops/paginação), `architecture` (Clean Code/Hexagonal) e `tests` (cobertura/determinismo), todos com **Structured Output (Zod)**.
- **Agente Juiz Anti-Alucinação**: valida cada comentário contra as linhas efetivamente adicionadas no diff (`parsePatch`), deduplica por `file:line` preservando a maior severidade e gera resumo executivo (com fallback determinístico).
- **RAG Híbrido no Weaviate (`packages/rag`)**: chunking semântico por headings Markdown, busca híbrida (BM25 + vetorial) com filtros por categoria/repositório e abstração `Embedder` (`OpenAIEmbedder` em produção, `HashEmbedder` determinístico offline).
- **Feedback Loop (Aprendizado Contínuo)**: reações 👍/👎 no dashboard ou API são persistidas no Postgres e indexadas na collection `ReviewExample` no Weaviate para calibrar futuras revisões.
- **Evals (`packages/agents/evals/`)**: dataset golden (`sql-injection`, `n-plus-one`, `clean-pr`) medindo `precision`, `recall` e `F1`.

---

## 🛠️ Engenharia Aumentada por IA (AI-Augmented Process)

O desenvolvimento seguiu um fluxo disciplinado e auditável usando ferramentas inteligentes customizadas no próprio repositório:

| Pilar | Implementação no Repositório | Papel no Processo |
|---|---|---|
| **Spec-Driven Development** | `specs/001` a `specs/004` (`spec.md`, `plan.md`, `tasks.md`) | Nenhuma feature foi codificada sem especificação funcional, plano arquitetural (portas/adaptadores) e critérios de aceitação testáveis. |
| **Skills Customizadas** | `.agents/skills/`: `/new-spec`, `/implement-task`, `/review-self`, `/add-expert` | Padronizam criação de specs, TDD por tarefa, auto-revisão em 4 lentes antes de PR e adição declarativa de novos experts. |
| **Subagentes Customizados** | `.agents/agents/`: `test-writer.md`, `refactorer.md` | Separação de responsabilidades: geração de testes determinísticos com fakes e refatoração segura com testes verdes. |
| **Histórico Auditável de IA** | `ai-log/0001` a `ai-log/0006` ([índice](ai-log/README.md)) | Registra prompts, decisões arquiteturais, o que foi aceito/rejeitado (ex.: bug real de `@types/express` detectado ao adicionar `tsc --noEmit`) e exemplos de traces. |

---

## ✅ Evidências do Pipeline de CI & Qualidade

O workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) executa automaticamente a cada push/PR no GitHub Actions validando **integração real**, **migrations**, **cobertura com gates** e **observabilidade**:

| Evidência / Requisito | Como é validado no CI (`test-and-build`) | Status |
|---|---|---|
| **1. Testes de Integração Reais (`RUN_INTEGRATION=1`)** | Sobe `postgres:16`, `redis:7` e `weaviate:1.27.0` via `docker compose` (com retry automático) e executa `RUN_INTEGRATION=1 pnpm test`, validando ingestão + busca híbrida no Weaviate real (`weaviate-store.int.spec.ts`). | ✅ Ativo no CI |
| **2. Prisma Migrations & Adapter Real** | Executa `pnpm --filter @reviewpilot/db generate` e `prisma migrate deploy` aplicando a migration `20261208000000_init`, seguido do teste de integração do `PrismaReviewRepository` (`repository.int.spec.ts`) contra o Postgres real. | ✅ Ativo no CI |
| **3. Cobertura (%) + Gate Mínimo + Artefato** | Executa `vitest --coverage` (`@vitest/coverage-v8`) com gate mínimo configurado em `packages/agents/vitest.config.ts` (`lines >= 75%`, `functions >= 75%`) e publica o relatório LCOV como artefato `coverage-agents`. | ✅ Ativo no CI |
| **4. Observabilidade Granular + Smoke E2E** | `ReviewService` mede e envia `expertSpans` (`expert`, `durationMs`, `findingsCount`, `status`) ao `TraceRecorder` (validado em `review-service.spec.ts` e documentado em `ai-log/0006`). O CI também sobe a API e executa um **smoke e2e** enviando webhook HMAC-SHA256 e confirmando o job `acme/app#9@cafe` no Redis (`bull:review-pr:*`). | ✅ Ativo no CI |

### Resumo da Suíte Automatizada
- **Typecheck + Testes Unitários (`pnpm test`)**: **42 testes passando** em 6 pacotes (`api`: 16, `agents`: 17, `rag`: 3, `db`: 2, `observability`: 2, `worker`: 2).
- **Testes de Integração (`RUN_INTEGRATION=1`)**: **+3 testes reais** contra Weaviate (ingestão + busca híbrida + filtro por categoria) e Postgres (`PrismaReviewRepository` + `Feedback`).
- **Evals (`pnpm --filter @reviewpilot/agents eval`)**: `precision=1.00`, `recall=1.00` no modo determinístico offline (suporta `OPENAI_API_KEY` para evals reais).
- **Dashboard (`pnpm --filter @reviewpilot/web build`)**: build de produção Next.js 15 validado no CI.

---

## 📁 Estrutura do Monorepo

```text
apps/api               NestJS: webhooks GitHub (HMAC), API de histórico e feedback 👍/👎
apps/worker            BullMQ Worker: consome fila, roda grafo LangGraph, persiste e envia traces
apps/web               Dashboard Next.js 15: métricas por severidade, histórico e feedback
packages/agents        4 Experts + Juiz + Grafo LangGraph.js + Evals golden
packages/rag           Chunking Markdown, Embedders, WeaviateGuidelineStore e WeaviateFeedbackStore
packages/db            Prisma schema, migrations SQL, PrismaReviewRepository e InMemoryReviewRepository
packages/observability OpenTelemetry (OTLP → Collector/Tempo), Pino logger e Langfuse TraceRecorder
packages/shared        Tipos compartilhados e contratos de fila
docs/guidelines/       Base de conhecimento inicial (security, performance, architecture, tests)
specs/                 Especificações spec-driven (001 a 004)
ai-log/                Histórico auditável de uso de IA (0001 a 0006)
.agents/               Skills customizadas e subagentes
infra/                 Configurações OTel Collector, Tempo e Prometheus
```

---

## 🚀 Rodando Localmente

Pré-requisitos: **Node 22+**, **pnpm 12+**, **Docker**.

```bash
cp .env.example .env
pnpm install
pnpm infra:up
pnpm --filter @reviewpilot/db generate
pnpm --filter @reviewpilot/db exec prisma migrate deploy
pnpm --filter @reviewpilot/rag ingest -- --reset
pnpm dev
```

Para receber webhooks reais do GitHub em ambiente local:
```bash
npx smee -u https://smee.io/<seu-canal> -t http://localhost:3000/webhooks/github
```

## 🧪 Pipeline de Integração Local (Espelho do CI)

```bash
pnpm infra:up
pnpm --filter @reviewpilot/db generate
DATABASE_URL=postgresql://rp:rp@localhost:5432/reviewpilot pnpm --filter @reviewpilot/db exec prisma migrate deploy
DATABASE_URL=postgresql://rp:rp@localhost:5432/reviewpilot RUN_INTEGRATION=1 pnpm test
pnpm --filter @reviewpilot/agents test -- --coverage
pnpm --filter @reviewpilot/agents eval
pnpm --filter @reviewpilot/web build
```

## 🔐 Secrets no CI (GitHub Actions)
- Nunca commite `.env` ou chaves privadas `*.pem` (já protegidos no `.gitignore`).
- O CI executa 100% offline sem exposição de credenciais usando `HashEmbedder`, `FakeLlm` e `NoopTraceRecorder`.
- Para rodar evals com LLM real ou enviar traces no CI, configure em **Settings → Secrets and variables → Actions**: `OPENAI_API_KEY`, `LANGFUSE_PUBLIC_KEY` e `LANGFUSE_SECRET_KEY`.
