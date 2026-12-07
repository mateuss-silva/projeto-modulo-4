---
name: add-expert
description: Adiciona um novo agente expert ao grafo LangGraph de revisão (packages/agents). Use para /add-expert <nome>.
---
# /add-expert

1. Crie `packages/agents/src/experts/<nome>.expert.ts` implementando a interface `Expert` (`name`, `appliesTo(file)`, `systemPrompt`, `ragFilter`).
2. O prompt deve: exigir saída estruturada (Zod schema `Finding[]`), citar a fonte RAG usada, e só comentar linhas presentes no diff.
3. Registre o expert em `packages/agents/src/experts/index.ts` (roteador o pega automaticamente).
4. Adicione guidelines do domínio em `docs/guidelines/<nome>/` e rode a ingestão para o Weaviate.
5. Crie teste unitário com LLM fake e pelo menos 2 casos no dataset de evals (`packages/agents/evals/`).
6. Registre em `ai-log/`.
