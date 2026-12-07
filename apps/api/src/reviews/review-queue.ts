import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Queue } from 'bullmq';
import { QUEUE_REVIEW, ReviewJob, reviewJobId } from '@reviewpilot/shared';

/** Port: anything able to schedule a PR review. */
export abstract class ReviewQueue {
  abstract enqueue(job: ReviewJob): Promise<string>;
}

/** Adapter: BullMQ/Redis implementation. jobId gives idempotency on redeliveries. */
@Injectable()
export class BullReviewQueue extends ReviewQueue implements OnModuleDestroy {
  private readonly queue = new Queue<ReviewJob>(QUEUE_REVIEW, {
    connection: { url: process.env.REDIS_URL ?? 'redis://localhost:6379' },
  });

  async enqueue(job: ReviewJob): Promise<string> {
    const jobId = reviewJobId(job);
    await this.queue.add(QUEUE_REVIEW, job, {
      jobId,
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 },
      removeOnComplete: 1000,
    });
    return jobId;
  }

  async onModuleDestroy() {
    await this.queue.close();
  }
}
