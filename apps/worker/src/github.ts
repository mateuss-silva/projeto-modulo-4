import { readFileSync } from 'node:fs';
import { createAppAuth } from '@octokit/auth-app';
import { Octokit } from '@octokit/rest';
import type { ChangedFile, ReviewResult } from '@reviewpilot/agents';
import type { ReviewJob } from '@reviewpilot/shared';

/** Port: fetches PR files and publishes a review. */
export interface PullRequestGateway {
  listFiles(job: ReviewJob): Promise<ChangedFile[]>;
  publishReview(job: ReviewJob, result: ReviewResult): Promise<void>;
}

/** Adapter: GitHub App via Octokit. */
export class OctokitGateway implements PullRequestGateway {
  constructor(
    private readonly appId: string,
    private readonly privateKey: string,
  ) {}

  private client(installationId: number): Octokit {
    return new Octokit({
      authStrategy: createAppAuth,
      auth: { appId: this.appId, privateKey: this.privateKey, installationId },
    });
  }

  async listFiles(job: ReviewJob): Promise<ChangedFile[]> {
    const octokit = this.client(job.installationId);
    const { data } = await octokit.pulls.listFiles({
      owner: job.owner,
      repo: job.repo,
      pull_number: job.prNumber,
      per_page: 100,
    });
    return data.map((f) => ({
      path: f.filename,
      status: f.status,
      patch: f.patch,
      additions: f.additions,
    }));
  }

  async publishReview(job: ReviewJob, result: ReviewResult): Promise<void> {
    const octokit = this.client(job.installationId);
    await octokit.pulls.createReview({
      owner: job.owner,
      repo: job.repo,
      pull_number: job.prNumber,
      commit_id: job.headSha,
      event: 'COMMENT',
      body: result.summary,
      comments: result.findings.map((f) => ({
        path: f.file,
        line: f.line,
        side: 'RIGHT',
        body: `**[${f.severity.toUpperCase()}] ${f.title}** _(${f.expert})_\n\n${f.body}${
          f.guideline ? `\n\n> Guideline: \`${f.guideline}\`` : ''
        }`,
      })),
    });
  }
}

/** Adapter: logs the review locally when GitHub credentials are not configured. */
export class DryRunGateway implements PullRequestGateway {
  async listFiles(): Promise<ChangedFile[]> {
    return [];
  }

  async publishReview(job: ReviewJob, result: ReviewResult): Promise<void> {
    console.log(`[dry-run] ${job.owner}/${job.repo}#${job.prNumber}@${job.headSha}`);
    console.log(result.summary);
    for (const f of result.findings) {
      console.log(`  - [${f.severity}] ${f.file}:${f.line} ${f.title} (${f.expert})`);
    }
  }
}

export function createPullRequestGateway(): PullRequestGateway {
  const appId = process.env.GITHUB_APP_ID;
  const keyPath = process.env.GITHUB_PRIVATE_KEY_PATH;
  if (appId && keyPath) {
    return new OctokitGateway(appId, readFileSync(keyPath, 'utf8'));
  }
  return new DryRunGateway();
}
