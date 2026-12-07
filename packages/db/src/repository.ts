import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';

export interface FindingInput {
  file: string;
  line: number;
  severity: string;
  title: string;
  body: string;
  expert: string;
  guideline?: string;
}

export interface SaveReviewInput {
  owner: string;
  repo: string;
  prNumber: number;
  headSha: string;
  summary: string;
  durationMs: number;
  findings: FindingInput[];
}

export interface StoredFinding extends FindingInput {
  id: string;
  reviewId: string;
  feedbacks: { id: string; reaction: 'up' | 'down'; comment?: string | null }[];
}

export interface StoredReview {
  id: string;
  owner: string;
  repo: string;
  prNumber: number;
  headSha: string;
  summary: string;
  durationMs: number;
  createdAt: Date;
  findings: StoredFinding[];
}

export interface ReviewRepository {
  saveReview(input: SaveReviewInput): Promise<StoredReview>;
  listReviews(limit?: number): Promise<StoredReview[]>;
  findFinding(findingId: string): Promise<(StoredFinding & { owner: string; repo: string }) | null>;
  addFeedback(findingId: string, reaction: 'up' | 'down', comment?: string): Promise<void>;
}

export class InMemoryReviewRepository implements ReviewRepository {
  private readonly reviews: StoredReview[] = [];

  async saveReview(input: SaveReviewInput): Promise<StoredReview> {
    const reviewId = randomUUID();
    const review: StoredReview = {
      id: reviewId,
      owner: input.owner,
      repo: input.repo,
      prNumber: input.prNumber,
      headSha: input.headSha,
      summary: input.summary,
      durationMs: input.durationMs,
      createdAt: new Date(),
      findings: input.findings.map((f) => ({
        ...f,
        id: randomUUID(),
        reviewId,
        feedbacks: [],
      })),
    };
    this.reviews.unshift(review);
    return review;
  }

  async listReviews(limit = 20): Promise<StoredReview[]> {
    return this.reviews.slice(0, limit);
  }

  async findFinding(findingId: string) {
    for (const r of this.reviews) {
      const found = r.findings.find((f) => f.id === findingId);
      if (found) return { ...found, owner: r.owner, repo: r.repo };
    }
    return null;
  }

  async addFeedback(findingId: string, reaction: 'up' | 'down', comment?: string): Promise<void> {
    for (const r of this.reviews) {
      const found = r.findings.find((f) => f.id === findingId);
      if (found) {
        found.feedbacks.push({ id: randomUUID(), reaction, comment });
        return;
      }
    }
    throw new Error(`Finding ${findingId} not found`);
  }
}

export class PrismaReviewRepository implements ReviewRepository {
  constructor(private readonly prisma: PrismaClient = new PrismaClient()) {}

  async saveReview(input: SaveReviewInput): Promise<StoredReview> {
    const created = await this.prisma.review.create({
      data: {
        owner: input.owner,
        repo: input.repo,
        prNumber: input.prNumber,
        headSha: input.headSha,
        summary: input.summary,
        durationMs: input.durationMs,
        findings: { create: input.findings },
      },
      include: { findings: { include: { feedbacks: true } } },
    });
    return created as unknown as StoredReview;
  }

  async listReviews(limit = 20): Promise<StoredReview[]> {
    const rows = await this.prisma.review.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: { findings: { include: { feedbacks: true } } },
    });
    return rows as unknown as StoredReview[];
  }

  async findFinding(findingId: string) {
    const f = await this.prisma.reviewFinding.findUnique({
      where: { id: findingId },
      include: { review: true, feedbacks: true },
    });
    if (!f) return null;
    return {
      ...(f as unknown as StoredFinding),
      owner: f.review.owner,
      repo: f.review.repo,
    };
  }

  async addFeedback(findingId: string, reaction: 'up' | 'down', comment?: string): Promise<void> {
    await this.prisma.feedback.create({ data: { findingId, reaction, comment } });
  }

  async close() {
    await this.prisma.$disconnect();
  }
}
