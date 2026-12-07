# Spec 001 — Webhook Ingestion

## Contexto
O GitHub notifica o ReviewPilot sobre eventos de PR. Precisamos aceitar com segurança e enfileirar a revisão sem bloquear a resposta.

## Requisitos funcionais
- RF1: `POST /webhooks/github` aceita eventos `pull_request` com actions `opened`, `synchronize`, `reopened`.
- RF2: Valida a assinatura `X-Hub-Signature-256` (HMAC SHA-256 com `GITHUB_WEBHOOK_SECRET`) em tempo constante.
- RF3: Assinatura inválida/ausente → `401`. Evento/ação ignorada → `202 { queued: false }`.
- RF4: Evento válido → enfileira job `review-pr` com `{ installationId, owner, repo, prNumber, headSha }` e responde `202 { queued: true, jobId }`.
- RF5: Idempotência: jobId = `${owner}/${repo}#${prNumber}@${headSha}` (redeliveries não duplicam).

## Não funcionais
- Resposta < 200ms (trabalho pesado no worker).
- Log estruturado com `deliveryId` (`X-GitHub-Delivery`) e span OTel.

## Critérios de aceitação
- [ ] Testes unitários para verificação de assinatura (válida, inválida, ausente).
- [ ] Testes para filtro de eventos e montagem do job.
- [ ] Teste e2e do controller com fila mockada.
