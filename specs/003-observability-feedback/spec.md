# Spec 003 — Observabilidade, Persistência e Feedback Loop

## Contexto
Para o sistema ser auditável, mensurável e aprender com o time, precisamos persistir cada revisão no Postgres, rastrear latência/custo/tokens com OpenTelemetry + Langfuse e transformar reações (👍/👎) em exemplos no Weaviate.

## Requisitos funcionais
- RF1 Persistência (`packages/db`):
  - `Review` (`owner`, `repo`, `prNumber`, `headSha`, `summary`, `durationMs`, `createdAt`)
  - `ReviewFinding` (`reviewId`, `file`, `line`, `severity`, `title`, `body`, `expert`, `guideline`)
  - `Feedback` (`findingId`, `reaction` `up|down`, `comment?`, `createdAt`)
- RF2 Observabilidade (`packages/observability`):
  - Setup OpenTelemetry (`initTelemetry(serviceName)`) exportando traces OTLP para `OTEL_EXPORTER_OTLP_ENDPOINT`.
  - Logger estruturado Pino (`createLogger(serviceName)`).
  - Wrapper Langfuse (`TraceRecorder`) com implementação real quando `LANGFUSE_PUBLIC_KEY`/`LANGFUSE_SECRET_KEY` estiverem presentes e no-op seguro caso contrário.
- RF3 Feedback Loop:
  - `POST /reviews/:id/findings/:findingId/feedback` recebe `{ reaction: 'up' | 'down', comment? }`, salva no Postgres e indexa um `ReviewExample` no Weaviate (`WeaviateFeedbackStore`).
  - `GET /reviews` retorna histórico paginado de reviews com contagem de achados e feedbacks (para o dashboard).
- RF4 Worker:
  - `ReviewService` grava o `Review` + `ReviewFinding[]` no repositório (porta `ReviewRepository`) e registra span/trace da execução.

## Não funcionais
- Testes unitários 100% offline usando repositórios in-memory e tracer no-op.
- Schema Prisma validado e migration gerada.

## Critérios de aceitação
- [ ] `packages/db`: schema Prisma válido + `InMemoryReviewRepository` + testes.
- [ ] `packages/observability`: `initTelemetry`, `createLogger`, `createTraceRecorder` (real + no-op) + testes.
- [ ] `packages/rag`: `WeaviateFeedbackStore` para `ReviewExample`.
- [ ] `apps/api`: `ReviewsController` (`GET /reviews`, `POST .../feedback`) + testes.
- [ ] `apps/worker`: `ReviewService` persistindo reviews e registrando traces + testes.
