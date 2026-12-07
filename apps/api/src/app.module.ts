import { Module } from '@nestjs/common';
import { InMemoryReviewRepository, PrismaReviewRepository } from '@reviewpilot/db';
import { createEmbedder, WeaviateFeedbackStore, type FeedbackStore } from '@reviewpilot/rag';
import { BullReviewQueue, ReviewQueue } from './reviews/review-queue';
import { FEEDBACK_STORE, REVIEW_REPOSITORY, ReviewsController } from './reviews/reviews.controller';
import { WebhooksController } from './webhooks/webhooks.controller';

const noopFeedbackStore: FeedbackStore = {
  async recordExample() {},
};

@Module({
  controllers: [WebhooksController, ReviewsController],
  providers: [
    { provide: ReviewQueue, useClass: BullReviewQueue },
    {
      provide: REVIEW_REPOSITORY,
      useFactory: () =>
        process.env.DATABASE_URL ? new PrismaReviewRepository() : new InMemoryReviewRepository(),
    },
    {
      provide: FEEDBACK_STORE,
      useFactory: () =>
        process.env.WEAVIATE_URL
          ? WeaviateFeedbackStore.connect(createEmbedder())
          : noopFeedbackStore,
    },
  ],
})
export class AppModule {}
