import { afterAll, describe, expect, it } from 'vitest';
import { PrismaReviewRepository } from './repository';

// Integration test against Postgres. Skipped unless RUN_INTEGRATION=1.
describe.skipIf(!process.env.RUN_INTEGRATION)('PrismaReviewRepository (integration)', () => {
  const repo = new PrismaReviewRepository();

  afterAll(async () => {
    await repo.close();
  });

  it('persists a review, lists it, and records feedback', async () => {
    const saved = await repo.saveReview({
      owner: 'acme',
      repo: 'int-test',
      prNumber: 99,
      headSha: 'deadbeef',
      summary: 'integration test',
      durationMs: 150,
      findings: [
        {
          file: 'src/app.ts',
          line: 12,
          severity: 'major',
          title: 'Test finding',
          body: 'Details',
          expert: 'security',
        },
      ],
    });

    expect(saved.id).toBeTruthy();
    expect(saved.findings).toHaveLength(1);

    const findingId = saved.findings[0].id;
    await repo.addFeedback(findingId, 'up', 'accurate');
    const found = await repo.findFinding(findingId);
    expect(found?.feedbacks.some((f) => f.reaction === 'up')).toBe(true);
  });
});
