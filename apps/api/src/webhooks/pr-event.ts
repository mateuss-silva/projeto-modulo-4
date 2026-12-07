import type { ReviewJob } from '@reviewpilot/shared';

const REVIEWABLE_ACTIONS = new Set(['opened', 'synchronize', 'reopened']);

interface PullRequestPayload {
  action?: string;
  installation?: { id: number };
  repository?: { name: string; owner: { login: string } };
  pull_request?: { number: number; draft?: boolean; head: { sha: string } };
}

/** Maps a GitHub webhook to a ReviewJob, or null if it should be ignored. */
export function toReviewJob(event: string | undefined, payload: PullRequestPayload): ReviewJob | null {
  if (event !== 'pull_request' || !REVIEWABLE_ACTIONS.has(payload.action ?? '')) return null;
  const { installation, repository, pull_request: pr } = payload;
  if (!installation || !repository || !pr || pr.draft) return null;
  return {
    installationId: installation.id,
    owner: repository.owner.login,
    repo: repository.name,
    prNumber: pr.number,
    headSha: pr.head.sha,
  };
}
