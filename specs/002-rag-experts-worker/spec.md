# Spec 002 — RAG + Agentes Experts + Worker

## Contexto
Um job `review-pr` na fila precisa virar comentários de revisão fundamentados nas guidelines do time.

## Requisitos funcionais
- RF1 Ingestão: arquivos markdown em `docs/guidelines/<categoria>/` são divididos por seção (heading) e indexados na collection Weaviate `Guideline` (`text`, `source`, `category`, `repo`) com vetor do Embedder.
- RF2 Busca híbrida: `search(query, { category?, repo?, limit })` usa BM25+vetor (`alpha` configurável) e filtros por propriedade.
- RF3 Experts: Segurança, Performance, Arquitetura, Testes. Cada um decide `appliesTo(file)`, recupera contexto RAG da sua categoria e retorna `Finding[]` estruturado (Zod): `file, line, severity(blocker|major|minor), title, body, guideline?`.
- RF4 Orquestração LangGraph: `route → experts (paralelo) → judge`.
- RF5 Juiz: descarta achados em linhas fora do diff (anti-alucinação), deduplica por `file:line` mantendo maior severidade, ordena por severidade e gera resumo.
- RF6 Worker: consome `review-pr`, busca arquivos do PR (porta `PullRequestGateway`), roda o grafo e publica a revisão. Sem credenciais GitHub → publicador dry-run (log).

## Não funcionais
- Domínio independente de provider: portas `Embedder`, `Retriever`, `StructuredLlm`, `PullRequestGateway`.
- Arquivos > 400 linhas alteradas ou binários/lockfiles são ignorados (custo).
- Cada expert gera span/trace (Langfuse em spec futura).

## Critérios de aceitação
- [ ] Unit: chunking, parse de patch, roteamento, juiz, expert com LLM fake.
- [ ] Integração: ingestão + busca híbrida contra Weaviate local (embedder fake determinístico).
- [ ] Unit: ReviewService com gateways fake.
