# Guidelines de Arquitetura e Clean Code

## Domínio independente de framework
Regras de negócio ficam em funções/classes puras. NestJS, BullMQ, Octokit e LangChain ficam em adaptadores atrás de portas (interfaces).

## Funções pequenas
Funções com mais de ~30 linhas ou mais de 3 níveis de indentação devem ser divididas.

## Nomes
Nomes revelam intenção. Evite `data`, `info`, `temp`, `handle2`. Booleanos começam com `is/has/should`.

## Tratamento de erros
Não engula exceções (`catch {}` vazio). Logue com contexto ou propague.

## Duplicação
Lógica repetida em 3+ lugares deve ser extraída.
