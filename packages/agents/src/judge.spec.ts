import { describe, expect, it } from 'vitest';
import { file, sqlPatch } from '../test/fakes';
import { judgeFindings, summarizeFindings } from './judge';
import type { Finding } from './types';

const f = (o: Partial<Finding>): Finding => ({
  file: 'src/a.ts', line: 2, severity: 'minor', title: 't', body: 'b', expert: 'x', ...o,
});
const files = [file('src/a.ts', sqlPatch), file('src/b.ts', '@@ -0,0 +1,3 @@\n+a\n+b\n+c')];

describe('judgeFindings', () => {
  it('drops findings on lines not added in the diff', () => {
    const out = judgeFindings([f({ line: 1 }), f({ line: 99 }), f({ file: 'other.ts' })], files);
    expect(out).toEqual([]);
  });

  it('deduplicates by location keeping the most severe and merging experts', () => {
    const out = judgeFindings(
      [f({ severity: 'minor', expert: 'architecture' }), f({ severity: 'blocker', expert: 'security', title: 'SQLi' })],
      files,
    );
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ severity: 'blocker', title: 'SQLi', expert: 'security+architecture' });
  });

  it('sorts by severity, file and line', () => {
    const out = judgeFindings(
      [f({ file: 'src/b.ts', line: 3 }), f({ file: 'src/b.ts', line: 1, severity: 'major' }), f({ severity: 'major' })],
      files,
    );
    expect(out.map((x) => `${x.file}:${x.line}`)).toEqual(['src/a.ts:2', 'src/b.ts:1', 'src/b.ts:3']);
  });
});

describe('summarizeFindings', () => {
  it('reports clean PRs', () => {
    expect(summarizeFindings([])).toContain('nenhum problema');
  });
  it('counts by severity', () => {
    expect(summarizeFindings([f({ severity: 'blocker' })])).toContain('| 1 | 0 | 0 |');
  });
});
