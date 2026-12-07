import 'reflect-metadata';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { InMemoryReviewRepository } from '@reviewpilot/db';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { FEEDBACK_STORE, REVIEW_REPOSITORY, ReviewsController } from './reviews.controller';

describe('ReviewsController', () => {
  let app: INestApplication;
  let repo: InMemoryReviewRepository;
  const feedbackStore = { recordExample: vi.fn().mockResolvedValue(undefined) };

  beforeAll(async () => {
    repo = new InMemoryReviewRepository();
    const mod = await Test.createTestingModule({
      controllers: [ReviewsController],
      providers: [
        { provide: REVIEW_REPOSITORY, useValue: repo },
        { provide: FEEDBACK_STORE, useValue: feedbackStore },
      ],
    }).compile();
    app = mod.createNestApplication();
    await app.init();
  });

  afterAll(() => app.close());

  it('lists saved reviews and records feedback into repo + Weaviate store', async () => {
    const saved = await repo.saveReview({
      owner: 'acme',
      repo: 'app',
      prNumber: 12,
      headSha: 'abc',
      summary: '1 issue',
      durationMs: 250,
      findings: [
        {
          file: 'src/a.ts',
          line: 4,
          severity: 'major',
          title: 'Avoid any',
          body: 'Use unknown',
          expert: 'architecture',
        },
      ],
    });

    const listRes = await request(app.getHttpServer()).get('/reviews').expect(200);
    expect(listRes.body).toHaveLength(1);
    expect(listRes.body[0].prNumber).toBe(12);

    const findingId = saved.findings[0].id;
    await request(app.getHttpServer())
      .post(`/reviews/findings/${findingId}/feedback`)
      .send({ reaction: 'up', comment: 'helpful' })
      .expect(201);

    expect(feedbackStore.recordExample).toHaveBeenCalledWith(
      expect.objectContaining({ reaction: 'up', expert: 'architecture', repo: 'acme/app' }),
    );
  });

  it('rejects invalid reaction with 400', async () => {
    await request(app.getHttpServer())
      .post('/reviews/findings/any-id/feedback')
      .send({ reaction: 'meh' })
      .expect(400);
  });
});
