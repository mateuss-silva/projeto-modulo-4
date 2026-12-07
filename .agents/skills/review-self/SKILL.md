---
name: review-self
description: Auto-revisão do diff atual contra as guidelines do projeto antes do commit/PR. Use para /review-self.
---
# /review-self

1. Rode `git diff --staged` (ou `git diff main...HEAD`).
2. Avalie em 4 lentes (as mesmas dos experts do produto): Segurança, Performance, Arquitetura/Clean Code, Testes.
3. Para cada achado: arquivo:linha, severidade (blocker/major/minor), justificativa citando `docs/guidelines/*` quando aplicável, sugestão.
4. Verifique: cada mudança de código tem teste? A spec correspondente foi atualizada?
5. Não altere arquivos; apenas reporte. Registre o resumo em `ai-log/`.
