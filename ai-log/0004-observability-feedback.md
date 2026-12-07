# 0004 — Observabilidade, Persistência e Feedback Loop (Spec 003)

- **Data:** 2026-12-07
- **Ferramenta/Modelo:** Antigravity
- **Objetivo:** Implementar persistência Prisma/Postgres (`packages/db`), observabilidade OTel+Pino+Langfuse (`packages/observability`), feedback loop (`WeaviateFeedbackStore` + `ReviewsController`) e integração no worker.
- **Saída da IA:**
  - `packages/db`: schema Prisma (`Review`, `ReviewFinding`, `Feedback`), `ReviewRepository` + `PrismaReviewRepository` + `InMemoryReviewRepository`.
  - `packages/observability`: `initTelemetry`, `createLogger`, `TraceRecorder` (`LangfuseTraceRecorder` + `NoopTraceRecorder`).
  - `packages/rag`: `WeaviateFeedbackStore` (collection `ReviewExample`).
  - `apps/api`: `ReviewsController` (`GET /reviews`, `POST /reviews/findings/:findingId/feedback`).
  - `apps/worker`: `ReviewService` gravando histórico e traces.
- **Aceito:** Portas (`ReviewRepository`, `TraceRecorder`, `FeedbackStore`) mantiveram todos os testes 100% offline.
- **Rejeitado/alterado:** Ajuste de import no `@opentelemetry/resources@1.27.0` (`Resource` em vez de `resourceFromAttributes`).
- **Validação:** `pnpm test` verde em todos os 6 pacotes (db: 2, observability: 2, agents: 15, rag: 3 unit, api: 16, worker: 2).
