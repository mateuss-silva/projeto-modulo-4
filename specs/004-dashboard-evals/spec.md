# Spec 004 — Dashboard Next.js e Evals

## Contexto
Para fechar o ciclo do ReviewPilot, precisamos de:
1. Um dashboard web (`apps/web`) para visualizar o histórico de revisões, métricas por expert/severidade e enviar feedback 👍/👎.
2. Uma suíte de **evals** (`packages/agents/evals/`) com PRs "golden" para medir precision, recall e F1 dos agentes.

## Requisitos funcionais
- RF1 Evals (`packages/agents/evals/`):
  - Dataset golden com casos cobrindo Segurança (SQLi), Performance (N+1), Arquitetura e Testes.
  - Função `evaluateFindings(predicted, expected)` retornando `{ precision, recall, f1, tp, fp, fn }`.
  - Script `eval` que roda o grafo contra o dataset (usando `FakeLlm` offline por padrão ou `LangChainStructuredLlm` quando `OPENAI_API_KEY` estiver definida).
- RF2 Dashboard (`apps/web`):
  - Página principal listando revisões vindas de `GET ${API_URL}/reviews`.
  - Cards de resumo: total de revisões, total de achados, distribuição por severidade (`blocker`, `major`, `minor`) e por expert.
  - Botões 👍/👎 em cada achado disparando `POST ${API_URL}/reviews/findings/:id/feedback`.

## Critérios de aceitação
- [ ] `packages/agents`: testes unitários para `evaluateFindings` e execução do script `eval`.
- [ ] `apps/web`: build Next.js (`next build`) passando sem erros.
