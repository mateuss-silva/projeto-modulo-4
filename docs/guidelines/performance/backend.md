# Guidelines de Performance

## N+1 queries
Evite executar queries dentro de loops. Use `include`/joins, `findMany` com `in`, ou DataLoader.

## Await em loop
`await` sequencial dentro de `for` para operações independentes deve virar `Promise.all` (com limite de concorrência se forem muitas).

## Paginação
Endpoints que retornam listas devem ser paginados; nunca `findMany()` sem `take`.

## Trabalho pesado na request
Processamento > 200ms (LLM, chamadas externas) deve ir para fila (BullMQ), respondendo 202.
