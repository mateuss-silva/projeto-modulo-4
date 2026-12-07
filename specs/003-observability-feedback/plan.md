# Plan 003

- `packages/db`: Prisma schema em `prisma/schema.prisma`, porta `ReviewRepository`, `PrismaReviewRepository` e `InMemoryReviewRepository` (para testes sem banco).
- `packages/observability`: `@opentelemetry/sdk-node` + `@opentelemetry/exporter-trace-otlp-http`, `pino`, `langfuse` com interface `TraceRecorder`.
- `packages/rag`: `WeaviateFeedbackStore` na collection `ReviewExample` (`text`, `reaction`, `expert`, `repo`).
- `apps/api`: `ReviewsModule` / `ReviewsController` com `ReviewRepository` e `FeedbackStore` injetados via portas.
- `apps/worker`: `ReviewService` recebe `ReviewRepository` e `TraceRecorder` opcionais (default no-op) para manter compatibilidade e testabilidade.
