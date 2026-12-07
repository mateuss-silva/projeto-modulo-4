import { describe, expect, it } from 'vitest';
import { parsePatch } from './patch';

const patch = [
  '@@ -10,3 +10,4 @@ export class A {',
  ' const a = 1;',
  '-const b = 2;',
  '+const b = 3;',
  '+const c = 4;',
  ' const d = 5;',
  '@@ -40,1 +41,2 @@',
  ' x();',
  '+y();',
  '\\ No newline at end of file',
].join('\n');

describe('parsePatch', () => {
  it('collects new-file line numbers of added lines across hunks', () => {
    expect([...parsePatch(patch).addedLines]).toEqual([11, 12, 42]);
  });

  it('annotates added lines with their line number', () => {
    const { annotated } = parsePatch(patch);
    expect(annotated).toContain('L11 +const b = 3;');
    expect(annotated).toContain('L42 +y();');
    expect(annotated).not.toContain('No newline');
  });

  it('returns empty set for a patch with only deletions', () => {
    expect(parsePatch('@@ -1,1 +0,0 @@\n-gone').addedLines.size).toBe(0);
  });
});
