import { reviewFiles, type ReviewGraphDeps } from '@reviewpilot/agents';
import type { ReviewJob } from '@reviewpilot/shared';
import type { PullRequestGateway } from './github';

export class ReviewService {
  constructor(
    private readonly gateway: PullRequestGateway,
    private readonly graphDeps: ReviewGraphDeps,
  ) {}

  async process(job: ReviewJob): Promise<void> {
    const files = await this.gateway.listFiles(job);
    if (!files.length) return;
    const result = await reviewFiles(files, this.graphDeps);
    await this.gateway.publishReview(job, result);
  }
}
