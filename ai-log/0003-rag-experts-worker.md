# 0003 — RAG + Agentes Experts + Worker (Spec 002)

- **Data:** 2026-12-07
- **Ferramenta/Modelo:** Antigravity
- **Objetivo:** Implementar ingestão/busca híbrida no Weaviate (`packages/rag`), grafo multi-agente LangGraph com 4 experts + Juiz (`packages/agents`) e worker BullMQ (`apps/worker`).
- **Prompt (resumo):** Seguir com a spec 002 deixando credenciais externas (GitHub App, OpenAI, Langfuse) para o final.
- **Saída da IA:**
  - `packages/rag`: `chunkMarkdown`, `Embedder` (`OpenAIEmbedder` + `HashEmbedder`), `WeaviateGuidelineStore`, CLI `ingest` e 4 arquivos em `docs/guidelines/`.
  - `packages/agents`: `parsePatch`, 4 experts declarativos (`security`, `performance`, `architecture`, `tests`), `runExpert`, `judgeFindings`, `buildReviewGraph` (LangGraph).
  - `apps/worker`: `ReviewService`, `OctokitGateway`, `DryRunGateway`, `main.ts`.
- **Aceito:** Portas (`Embedder`, `Retriever`, `StructuredLlm`, `PullRequestGateway`) permitem testar 100% offline com fakes determinísticos.
- **Rejeitado/alterado:** Vetorização automática `text2vec-openai` no Weaviate substituída por vetores fornecidos pelo cliente (`HashEmbedder` offline / `OpenAIEmbedder` em produção).
- **Validação:** `pnpm test` verde em todos os pacotes (api: 14, agents: 15, rag: 3 unit + 2 int, worker: 2) + ingestão real de 18 chunks no Weaviate local.
