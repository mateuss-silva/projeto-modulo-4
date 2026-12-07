import { describe, expect, it } from 'vitest';
import { toReviewJob } from './pr-event';

const payload = (over: Record<string, unknown> = {}) => ({
  action: 'opened',
  installation: { id: 7 },
  repository: { name: 'app', owner: { login: 'acme' } },
  pull_request: { number: 42, head: { sha: 'abc123' } },
  ...over,
});

describe('toReviewJob', () => {
  it('builds a job for an opened PR', () => {
    expect(toReviewJob('pull_request', payload())).toEqual({
      installationId: 7, owner: 'acme', repo: 'app', prNumber: 42, headSha: 'abc123',
    });
  });
  it.each(['synchronize', 'reopened'])('accepts action %s', (action) => {
    expect(toReviewJob('pull_request', payload({ action }))).not.toBeNull();
  });
  it('ignores closed PRs', () => {
    expect(toReviewJob('pull_request', payload({ action: 'closed' }))).toBeNull();
  });
  it('ignores other events', () => {
    expect(toReviewJob('push', payload())).toBeNull();
  });
  it('ignores draft PRs', () => {
    const draft = payload({ pull_request: { number: 1, draft: true, head: { sha: 'x' } } });
    expect(toReviewJob('pull_request', draft)).toBeNull();
  });
});
