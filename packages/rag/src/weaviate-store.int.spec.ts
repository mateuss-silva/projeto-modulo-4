import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { chunkMarkdown } from './chunk';
import { HashEmbedder } from './embedder';
import { WeaviateGuidelineStore } from './weaviate-store';

// Integration test against the docker-compose Weaviate. Skipped unless RUN_INTEGRATION=1.
describe.skipIf(!process.env.RUN_INTEGRATION)('WeaviateGuidelineStore (integration)', () => {
  let store: WeaviateGuidelineStore;

  beforeAll(async () => {
    store = await WeaviateGuidelineStore.connect(new HashEmbedder(), undefined, 'GuidelineTest');
    await store.dropCollection().catch(() => undefined);
    await store.ingest(
      chunkMarkdown('## SQL Injection\nNever concatenate user input into SQL queries; use parameterized queries.', 'sec.md'),
      'security',
    );
    await store.ingest(
      chunkMarkdown('## N+1 queries\nAvoid running a database query inside a loop; batch or join.', 'perf.md'),
      'performance',
    );
  });

  afterAll(async () => {
    await store.dropCollection();
    await store.close();
  });

  it('finds the relevant guideline with hybrid search', async () => {
    const [top] = await store.search('string concatenation in SQL query with user input');
    expect(top.source).toBe('sec.md');
  });

  it('filters by category', async () => {
    const docs = await store.search('query', { category: 'performance' });
    expect(docs.length).toBeGreaterThan(0);
    expect(docs.every((d) => d.category === 'performance')).toBe(true);
  });
});
