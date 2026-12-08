import { reviewFiles, type ReviewGraphDeps } from '@reviewpilot/agents';
import type { ReviewRepository } from '@reviewpilot/db';
import type { TraceRecorder } from '@reviewpilot/observability';
import type { ReviewJob } from '@reviewpilot/shared';
import type { PullRequestGateway } from './github';

export interface ReviewServiceOpts {
  repo?: ReviewRepository;
  tracer?: TraceRecorder;
}

export class ReviewService {
  constructor(
    private readonly gateway: PullRequestGateway,
    private readonly graphDeps: ReviewGraphDeps,
    private readonly opts: ReviewServiceOpts = {},
  ) {}

  async process(job: ReviewJob): Promise<void> {
    const start = Date.now();
    const files = await this.gateway.listFiles(job);
    if (!files.length) return;

    const result = await reviewFiles(files, this.graphDeps);
    await this.gateway.publishReview(job, result);

    const durationMs = Date.now() - start;
    await this.opts.repo?.saveReview({
      owner: job.owner,
      repo: job.repo,
      prNumber: job.prNumber,
      headSha: job.headSha,
      summary: result.summary,
      durationMs,
      findings: result.findings,
    });

    await this.opts.tracer?.recordReview({
      name: 'review-pr',
      durationMs,
      metadata: { owner: job.owner, repo: job.repo, prNumber: job.prNumber, headSha: job.headSha },
      output: { findingsCount: result.findings.length },
      expertSpans: result.expertMetrics,
    });
  }
}
