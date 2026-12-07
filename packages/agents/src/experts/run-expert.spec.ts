import { describe, expect, it } from 'vitest';
import { FakeLlm, FakeRetriever, file, findings, sqlPatch } from '../../test/fakes';
import { securityExpert, testsExpert, performanceExpert } from './index';
import { runExpert } from './run-expert';

const guideline = { text: 'Use parameterized queries', source: 'security/owasp.md', category: 'security' };

describe('runExpert', () => {
  it('retrieves guidelines of its category and injects them + annotated diff into the prompt', async () => {
    const llm = new FakeLlm();
    const retriever = new FakeRetriever([guideline, { ...guideline, category: 'performance', source: 'perf.md' }]);
    await runExpert(securityExpert, [file('src/a.ts', sqlPatch)], { llm, retriever });

    expect(retriever.queries[0].opts).toMatchObject({ category: 'security' });
    expect(llm.calls[0].system).toContain('[security/owasp.md]');
    expect(llm.calls[0].system).not.toContain('perf.md');
    expect(llm.calls[0].user).toContain('L2 +db.query(');
    expect(llm.calls[0].runName).toBe('expert:security');
  });

  it('tags returned findings with the expert name', async () => {
    const llm = new FakeLlm({ 'expert:security': findings({ severity: 'blocker', title: 'SQL injection' }) });
    const out = await runExpert(securityExpert, [file('src/a.ts', sqlPatch)], { llm, retriever: new FakeRetriever() });
    expect(out).toEqual([expect.objectContaining({ expert: 'security', severity: 'blocker', title: 'SQL injection' })]);
  });

  it('skips the LLM when no file applies', async () => {
    const llm = new FakeLlm();
    const out = await runExpert(performanceExpert, [file('src/a.spec.ts', sqlPatch), file('README.md', sqlPatch)], {
      llm,
      retriever: new FakeRetriever(),
    });
    expect(out).toEqual([]);
    expect(llm.calls).toHaveLength(0);
  });

  it('ignores files without patch (binary/too large)', async () => {
    const llm = new FakeLlm();
    await runExpert(testsExpert, [{ path: 'src/big.ts', status: 'modified', additions: 5000 }], {
      llm,
      retriever: new FakeRetriever(),
    });
    expect(llm.calls).toHaveLength(0);
  });
});
