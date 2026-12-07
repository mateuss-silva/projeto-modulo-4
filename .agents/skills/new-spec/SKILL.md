---
name: new-spec
description: Cria uma nova feature spec-driven em specs/NNN-<slug>/ com spec.md, plan.md e tasks.md. Use quando o usuário pedir uma nova feature ou /new-spec.
---
# /new-spec

1. Descubra o próximo número em `specs/` (NNN com 3 dígitos).
2. Entreviste o usuário (uma pergunta por vez) até ter: contexto, requisitos funcionais (RFn), não funcionais e critérios de aceitação testáveis.
3. Crie `specs/NNN-<slug>/spec.md` (o QUÊ, sem detalhes de implementação).
4. Crie `plan.md` (o COMO: módulos afetados, portas/adaptadores, decisões e alternativas rejeitadas).
5. Crie `tasks.md` com tarefas pequenas `- [ ] Tn ...`, cada uma com teste associado.
6. Registre a sessão em `ai-log/` usando `ai-log/TEMPLATE.md` e atualize `ai-log/README.md`.
Nunca escreva código de produção nesta skill.
