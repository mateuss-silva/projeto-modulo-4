import { describe, expect, it } from 'vitest';
import { chunkMarkdown } from './chunk';

describe('chunkMarkdown', () => {
  it('creates one chunk per heading, prefixing the heading', () => {
    const md = '# Title\nintro\n## SQL Injection\nuse params\n## XSS\nescape output';
    const chunks = chunkMarkdown(md, 'sec.md');
    expect(chunks.map((c) => c.heading)).toEqual(['Title', 'SQL Injection', 'XSS']);
    expect(chunks[1].text).toBe('SQL Injection\nuse params');
    expect(chunks.every((c) => c.source === 'sec.md')).toBe(true);
  });

  it('skips empty sections', () => {
    expect(chunkMarkdown('## A\n\n## B\ncontent', 'x')).toHaveLength(1);
  });

  it('splits oversize sections by paragraph', () => {
    const para = 'x'.repeat(900);
    const chunks = chunkMarkdown(`## Big\n${para}\n\n${para}`, 'x');
    expect(chunks).toHaveLength(2);
    expect(chunks.every((c) => c.text.length <= 1500 + 10)).toBe(true);
  });
});
