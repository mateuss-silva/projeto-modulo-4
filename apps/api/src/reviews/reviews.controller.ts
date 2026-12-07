import { BadRequestException, Body, Controller, Get, Inject, NotFoundException, Param, Post, Query } from '@nestjs/common';
import type { ReviewRepository } from '@reviewpilot/db';
import type { FeedbackStore } from '@reviewpilot/rag';

export const REVIEW_REPOSITORY = 'REVIEW_REPOSITORY';
export const FEEDBACK_STORE = 'FEEDBACK_STORE';

@Controller('reviews')
export class ReviewsController {
  constructor(
    @Inject(REVIEW_REPOSITORY) private readonly repo: ReviewRepository,
    @Inject(FEEDBACK_STORE) private readonly feedbackStore: FeedbackStore,
  ) {}

  @Get()
  async list(@Query('limit') limit?: string) {
    const parsed = limit ? Math.min(Number(limit) || 20, 100) : 20;
    return this.repo.listReviews(parsed);
  }

  @Post('findings/:findingId/feedback')
  async feedback(
    @Param('findingId') findingId: string,
    @Body() body: { reaction?: 'up' | 'down'; comment?: string },
  ) {
    if (body?.reaction !== 'up' && body?.reaction !== 'down') {
      throw new BadRequestException('reaction must be "up" or "down"');
    }
    const finding = await this.repo.findFinding(findingId);
    if (!finding) {
      throw new NotFoundException(`Finding ${findingId} not found`);
    }

    await this.repo.addFeedback(findingId, body.reaction, body.comment);
    await this.feedbackStore.recordExample({
      text: `[${finding.severity}] ${finding.title}\n${finding.body}`,
      reaction: body.reaction,
      expert: finding.expert,
      repo: `${finding.owner}/${finding.repo}`,
    });

    return { ok: true };
  }
}
