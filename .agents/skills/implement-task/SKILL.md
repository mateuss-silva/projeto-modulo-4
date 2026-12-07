---
name: implement-task
description: Implementa uma tarefa de specs/*/tasks.md com TDD. Use para /implement-task <spec> <Tn>.
---
# /implement-task

1. Leia spec.md, plan.md e tasks.md da spec indicada. Se a tarefa contradiz a spec, pare e pergunte.
2. Escreva primeiro o teste (Vitest) que falha, cobrindo o critério de aceitação.
3. Implemente o mínimo para passar. Lógica de domínio em funções puras; framework (NestJS/BullMQ/LangChain) em adaptadores.
4. Rode `pnpm test --filter <pacote>`; só prossiga com verde.
5. Delegue ao subagente `refactorer` se houver duplicação ou funções > 30 linhas.
6. Marque `[x]` na tarefa e registre em `ai-log/` o que foi aceito/rejeitado.
