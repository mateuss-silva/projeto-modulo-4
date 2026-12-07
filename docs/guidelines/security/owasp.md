# Guidelines de Segurança

## SQL Injection
Nunca concatene entrada do usuário em queries SQL. Use queries parametrizadas ou o query builder do ORM (Prisma `$queryRaw` com template tag, nunca `$queryRawUnsafe` com input externo).

## Segredos no código
Tokens, senhas e chaves nunca devem ser commitados. Use variáveis de ambiente e um secret manager. Strings que parecem `sk-`, `ghp_`, `AKIA` são bloqueantes.

## Validação de entrada
Toda entrada externa (body, query, headers, webhooks) deve ser validada com schema (Zod/class-validator) antes de chegar ao domínio.

## Comparação de assinaturas
Assinaturas HMAC e tokens devem ser comparados com `crypto.timingSafeEqual`, nunca com `===`.

## XSS
Não use `dangerouslySetInnerHTML` ou `innerHTML` com conteúdo vindo do usuário sem sanitização (DOMPurify).
