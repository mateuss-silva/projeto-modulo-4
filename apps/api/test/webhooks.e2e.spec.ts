import 'reflect-metadata';
import { createHmac } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ReviewQueue } from '../src/reviews/review-queue';
import { WebhooksController } from '../src/webhooks/webhooks.controller';

const SECRET = 'test-secret';
const body = JSON.stringify({
  action: 'opened',
  installation: { id: 1 },
  repository: { name: 'app', owner: { login: 'acme' } },
  pull_request: { number: 5, head: { sha: 'deadbeef' } },
});
const sig = (b: string) => 'sha256=' + createHmac('sha256', SECRET).update(b).digest('hex');

describe('POST /webhooks/github', () => {
  let app: INestApplication;
  const queue = { enqueue: vi.fn().mockResolvedValue('acme/app#5@deadbeef') };

  beforeAll(async () => {
    process.env.GITHUB_WEBHOOK_SECRET = SECRET;
    const mod = await Test.createTestingModule({
      controllers: [WebhooksController],
      providers: [{ provide: ReviewQueue, useValue: queue }],
    }).compile();
    app = mod.createNestApplication({ rawBody: true });
    await app.init();
  });
  beforeEach(() => queue.enqueue.mockClear());
  afterAll(() => app.close());

  const post = (event: string, signature?: string) => {
    const r = request(app.getHttpServer())
      .post('/webhooks/github')
      .set('content-type', 'application/json')
      .set('x-github-event', event);
    if (signature) r.set('x-hub-signature-256', signature);
    return r.send(body);
  };

  it('enqueues a valid PR event', async () => {
    const res = await post('pull_request', sig(body)).expect(202);
    expect(res.body).toEqual({ queued: true, jobId: 'acme/app#5@deadbeef' });
    expect(queue.enqueue).toHaveBeenCalledWith(expect.objectContaining({ prNumber: 5 }));
  });

  it('returns 401 without signature', async () => {
    await post('pull_request').expect(401);
    expect(queue.enqueue).not.toHaveBeenCalled();
  });

  it('ignores non-PR events', async () => {
    const res = await post('push', sig(body)).expect(202);
    expect(res.body).toEqual({ queued: false });
  });
});
