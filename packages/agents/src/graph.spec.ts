import { describe, expect, it, vi } from 'vitest';
import { FakeLlm, FakeRetriever, file, findings, sqlPatch } from '../test/fakes';
import { reviewFiles } from './graph';

describe('review graph', () => {
  it('runs applicable experts, judges and summarises', async () => {
    const llm = new FakeLlm({
      'expert:security': findings({ severity: 'blocker', title: 'SQL injection' }),
      'expert:architecture': findings({ severity: 'minor', title: 'inline SQL' }, { line: 50, title: 'hallucinated' }),
      judge: { summary: 'Risco alto: SQL injection.' },
    });
    const res = await reviewFiles([file('src/a.ts', sqlPatch)], { llm, retriever: new FakeRetriever() });

    expect(llm.calls.map((c) => c.runName).sort()).toEqual(
      ['expert:architecture', 'expert:performance', 'expert:security', 'expert:tests', 'judge'].sort(),
    );
    expect(res.findings).toHaveLength(1);
    expect(res.findings[0]).toMatchObject({ title: 'SQL injection', expert: 'security+architecture' });
    expect(res.summary).toContain('Risco alto');
  });

  it('skips lockfiles, removed and huge files', async () => {
    const llm = new FakeLlm();
    const res = await reviewFiles(
      [
        file('pnpm-lock.yaml', sqlPatch),
        { ...file('src/old.ts', sqlPatch), status: 'removed' },
        { ...file('src/gen.ts', sqlPatch), additions: 5000 },
      ],
      { llm, retriever: new FakeRetriever() },
    );
    expect(llm.calls).toHaveLength(0);
    expect(res.summary).toContain('nenhum problema');
  });

  it('survives a failing expert and a failing judge', async () => {
    const logger = { warn: vi.fn() };
    const llm = new FakeLlm({
      'expert:security': new Error('rate limit'),
      'expert:tests': findings({ title: 'missing test' }),
      judge: new Error('timeout'),
    });
    const res = await reviewFiles([file('src/a.ts', sqlPatch)], { llm, retriever: new FakeRetriever(), logger });

    expect(res.findings.map((f) => f.title)).toEqual(['missing test']);
    expect(res.summary).toContain('| 0 | 1 | 0 |');
    expect(logger.warn).toHaveBeenCalledTimes(2);
  });
});
