import { describe, expect, it } from 'vitest';
import type { Finding } from '../src/types';
import { evaluateFindings } from './metrics';

const f = (file: string, line: number): Finding => ({
  file,
  line,
  severity: 'major',
  title: 't',
  body: 'b',
  expert: 'security',
});

describe('evaluateFindings', () => {
  it('computes 1.0 precision and recall on exact match', () => {
    const res = evaluateFindings([f('a.ts', 2)], [{ file: 'a.ts', line: 2, severity: 'blocker' }]);
    expect(res).toEqual({ tp: 1, fp: 0, fn: 0, precision: 1, recall: 1, f1: 1 });
  });

  it('computes partial precision and recall with FP and FN', () => {
    const res = evaluateFindings(
      [f('a.ts', 2), f('a.ts', 9)],
      [
        { file: 'a.ts', line: 2, severity: 'blocker' },
        { file: 'b.ts', line: 5, severity: 'major' },
      ],
    );
    expect(res.tp).toBe(1);
    expect(res.fp).toBe(1);
    expect(res.fn).toBe(1);
    expect(res.precision).toBe(0.5);
    expect(res.recall).toBe(0.5);
    expect(res.f1).toBe(0.5);
  });
});
