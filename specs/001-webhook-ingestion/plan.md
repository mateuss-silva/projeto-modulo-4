# Plan 001

- `packages/shared`: tipos `ReviewJob`, `QUEUE_REVIEW`.
- `apps/api/src/webhooks/signature.ts`: função pura `verifySignature(secret, rawBody, header)`.
- `apps/api/src/webhooks/pr-event.ts`: função pura `toReviewJob(event, payload)` → `ReviewJob | null`.
- `WebhooksController` usa raw body (NestJS `rawBody: true`), delega para funções puras e `ReviewQueue` (porta) → adaptador BullMQ.
- Decisão: funções puras separadas do framework para testabilidade (Hexagonal leve).
