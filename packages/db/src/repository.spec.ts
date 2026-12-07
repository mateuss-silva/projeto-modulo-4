import { describe, expect, it } from 'vitest';
import { InMemoryReviewRepository } from './repository';

describe('InMemoryReviewRepository', () => {
  it('saves a review, lists it, and records feedback on a finding', async () => {
    const repo = new InMemoryReviewRepository();
    const saved = await repo.saveReview({
      owner: 'acme',
      repo: 'app',
      prNumber: 7,
      headSha: 'abc',
      summary: 'ok',
      durationMs: 120,
      findings: [
        {
          file: 'src/a.ts',
          line: 10,
          severity: 'major',
          title: 'Avoid any',
          body: 'Use unknown',
          expert: 'architecture',
        },
      ],
    });

    const list = await repo.listReviews();
    expect(list).toHaveLength(1);
    expect(list[0].findings).toHaveLength(1);

    const findingId = saved.findings[0].id;
    await repo.addFeedback(findingId, 'up', 'good catch');
    const found = await repo.findFinding(findingId);
    expect(found?.feedbacks).toHaveLength(1);
    expect(found?.feedbacks[0].reaction).toBe('up');
  });

  it('throws when adding feedback to an unknown finding', async () => {
    const repo = new InMemoryReviewRepository();
    await expect(repo.addFeedback('missing', 'down')).rejects.toThrow();
  });
});
