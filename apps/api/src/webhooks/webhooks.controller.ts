import {
  Controller, Headers, HttpCode, Logger, Post, RawBodyRequest, Req, UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { ReviewQueue } from '../reviews/review-queue';
import { toReviewJob } from './pr-event';
import { verifySignature } from './signature';

@Controller('webhooks')
export class WebhooksController {
  private readonly logger = new Logger(WebhooksController.name);

  constructor(private readonly queue: ReviewQueue) {}

  @Post('github')
  @HttpCode(202)
  async github(
    @Req() req: RawBodyRequest<Request>,
    @Headers('x-hub-signature-256') signature?: string,
    @Headers('x-github-event') event?: string,
    @Headers('x-github-delivery') deliveryId?: string,
  ) {
    const secret = process.env.GITHUB_WEBHOOK_SECRET ?? '';
    if (!req.rawBody || !verifySignature(secret, req.rawBody, signature)) {
      throw new UnauthorizedException('invalid signature');
    }
    const job = toReviewJob(event, req.body);
    if (!job) return { queued: false };

    const jobId = await this.queue.enqueue(job);
    this.logger.log({ msg: 'review enqueued', deliveryId, jobId });
    return { queued: true, jobId };
  }
}
