# Plan 002

- `packages/rag`: `chunkMarkdown` (puro), `Embedder` (porta) + `OpenAIEmbedder` (LangChain) + `HashEmbedder` (fake determinístico), `WeaviateGuidelineStore` (ingest + hybrid search, weaviate-client v3), CLI `ingest`.
- `packages/agents`: `parsePatch` (linhas adicionadas), `Expert` (config declarativa) + `runExpert`, `StructuredLlm` (porta) + `LangChainStructuredLlm` (ChatOpenAI.withStructuredOutput), `judge` (puro), `buildReviewGraph` (LangGraph StateGraph).
- `apps/worker`: `ReviewService` (orquestra portas), `OctokitGateway` (GitHub App), `DryRunGateway`, `main.ts` com BullMQ Worker.

Decisões:
- Experts são dados (config) + um único `runExpert` → adicionar expert = adicionar config (skill `/add-expert`).
- Paralelismo dentro de um nó `experts` (Promise.all) em vez de `Send` — mais simples de testar; trocar se precisarmos de retry por expert.
- Alternativa rejeitada: vectorizer `text2vec-openai` no Weaviate — acopla o banco ao provider e impede testes offline.
