export const QUEUE_REVIEW = 'review-pr';

export interface ReviewJob {
  installationId: number;
  owner: string;
  repo: string;
  prNumber: number;
  headSha: string;
}

export const reviewJobId = (j: ReviewJob): string =>
  `${j.owner}/${j.repo}#${j.prNumber}@${j.headSha}`;
