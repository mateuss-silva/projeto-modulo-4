import type { GuidelineDoc, Retriever, SearchOptions } from '@reviewpilot/rag';
import type { ZodType } from 'zod';
import type { StructuredLlm } from '../src/llm';
import type { ChangedFile, LlmFindings } from '../src/types';

/** Fake LLM: returns a scripted response per runName and records every call. */
export class FakeLlm implements StructuredLlm {
  calls: { system: string; user: string; runName?: string }[] = [];
  constructor(private readonly responses: Record<string, unknown> = {}) {}

  async generate<T>(schema: ZodType<T>, system: string, user: string, runName?: string): Promise<T> {
    this.calls.push({ system, user, runName });
    const resp = this.responses[runName ?? ''] ?? { findings: [] };
    if (resp instanceof Error) throw resp;
    return schema.parse(resp);
  }
}

export class FakeRetriever implements Retriever {
  queries: { query: string; opts?: SearchOptions }[] = [];
  constructor(private readonly docs: GuidelineDoc[] = []) {}
  async search(query: string, opts?: SearchOptions) {
    this.queries.push({ query, opts });
    return this.docs.filter((d) => !opts?.category || d.category === opts.category);
  }
}

export const file = (path: string, patch: string): ChangedFile => ({ path, patch, status: 'modified', additions: 1 });

export const sqlPatch = '@@ -1,1 +1,2 @@\n const db = getDb();\n+db.query("SELECT * FROM users WHERE id=" + req.params.id);';

export const findings = (...f: Partial<LlmFindings['findings'][number]>[]) => ({
  findings: f.map((x) => ({ file: 'src/a.ts', line: 2, severity: 'major', title: 't', body: 'b', ...x })),
});
