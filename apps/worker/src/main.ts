import { Worker } from 'bullmq';
import { LangChainStructuredLlm } from '@reviewpilot/agents';
import { createEmbedder, WeaviateGuidelineStore } from '@reviewpilot/rag';
import { QUEUE_REVIEW, type ReviewJob } from '@reviewpilot/shared';
import { createPullRequestGateway } from './github';
import { ReviewService } from './review-service';

async function bootstrap() {
  const store = await WeaviateGuidelineStore.connect(createEmbedder());
  const llm = LangChainStructuredLlm.openai(process.env.EXPERT_MODEL ?? 'gpt-4o-mini');
  const judgeLlm = LangChainStructuredLlm.openai(process.env.JUDGE_MODEL ?? 'gpt-4o');
  const gateway = createPullRequestGateway();

  const service = new ReviewService(gateway, {
    llm,
    judgeLlm,
    retriever: store,
    logger: console,
  });

  const worker = new Worker<ReviewJob>(
    QUEUE_REVIEW,
    async (job) => {
      await service.process(job.data);
    },
    { connection: { url: process.env.REDIS_URL ?? 'redis://localhost:6379' } },
  );

  worker.on('completed', (job) => console.log(`completed ${job.id}`));
  worker.on('failed', (job, err) => console.error(`failed ${job?.id}:`, err));

  const shutdown = async () => {
    await worker.close();
    await store.close();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  console.log('ReviewPilot worker listening on queue:', QUEUE_REVIEW);
}

bootstrap().catch((err) => {
  console.error(err);
  process.exit(1);
});
