import { Module } from '@nestjs/common';
import { BullReviewQueue, ReviewQueue } from './reviews/review-queue';
import { WebhooksController } from './webhooks/webhooks.controller';

@Module({
  controllers: [WebhooksController],
  providers: [{ provide: ReviewQueue, useClass: BullReviewQueue }],
})
export class AppModule {}
