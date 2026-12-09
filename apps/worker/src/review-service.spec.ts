import { describe, expect, it, vi } from 'vitest';
import type { ChangedFile, ReviewResult, StructuredLlm } from '@reviewpilot/agents';
import type { Retriever } from '@reviewpilot/rag';
import type { ReviewJob } from '@reviewpilot/shared';
import type { PullRequestGateway } from './github';
import { ReviewService } from './review-service';

const job: ReviewJob = {
  installationId: 1,
  owner: 'acme',
  repo: 'app',
  prNumber: 10,
  headSha: 'abc123',
};

const fakeLlm: StructuredLlm = {
  async generate(schema, _sys, _usr, runName) {
    if (runName === 'expert:security') {
      return schema.parse({
        findings: [
          {
            file: 'src/a.ts',
            line: 2,
            severity: 'blocker',
            title: 'SQL injection',
            body: 'Use parameterized query',
          },
        ],
      });
    }
    if (runName === 'judge') {
      return schema.parse({ summary: 'Risco alto.' });
    }
    return schema.parse({ findings: [] });
  },
};

const fakeRetriever: Retriever = {
  async search() {
    return [];
  },
};

describe('ReviewService', () => {
  it('fetches PR files, runs review graph and publishes result', async () => {
    const files: ChangedFile[] = [
      { path: 'src/a.ts', status: 'modified', additions: 1, patch: '@@ -1,1 +1,2 @@\n a\n+db.query(x);' },
    ];
    const published: ReviewResult[] = [];
    const gateway: PullRequestGateway = {
      listFiles: vi.fn().mockResolvedValue(files),
      publishReview: vi.fn().mockImplementation(async (_j, res) => {
        published.push(res);
      }),
    };

    const tracer = { recordReview: vi.fn().mockResolvedValue(undefined), shutdown: vi.fn() };
    const service = new ReviewService(gateway, { llm: fakeLlm, retriever: fakeRetriever }, { tracer });
    await service.process(job);

    expect(gateway.listFiles).toHaveBeenCalledWith(job);
    expect(gateway.publishReview).toHaveBeenCalledTimes(1);
    expect(published[0].findings).toHaveLength(1);
    expect(published[0].findings[0].title).toBe('SQL injection');
    expect(tracer.recordReview).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'review-pr',
        expertSpans: expect.arrayContaining([
          expect.objectContaining({ expert: 'security', findingsCount: 1, status: 'ok' }),
        ]),
      }),
    );
  });

  it('skips publishing when PR has no files', async () => {
    const gateway: PullRequestGateway = {
      listFiles: vi.fn().mockResolvedValue([]),
      publishReview: vi.fn(),
    };

    const service = new ReviewService(gateway, { llm: fakeLlm, retriever: fakeRetriever });
    await service.process(job);

    expect(gateway.publishReview).not.toHaveBeenCalled();
  });
});
