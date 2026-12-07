import weaviate, { WeaviateClient } from 'weaviate-client';
import type { Embedder } from './embedder';

export interface FeedbackExampleInput {
  text: string;
  reaction: 'up' | 'down';
  expert: string;
  repo: string;
}

export interface FeedbackStore {
  recordExample(example: FeedbackExampleInput): Promise<void>;
}

export const REVIEW_EXAMPLE_COLLECTION = 'ReviewExample';

/** Stores human feedback (👍/👎) on review findings in Weaviate for future few-shot retrieval. */
export class WeaviateFeedbackStore implements FeedbackStore {
  constructor(
    private readonly client: WeaviateClient,
    private readonly embedder: Embedder,
    private readonly collectionName = REVIEW_EXAMPLE_COLLECTION,
  ) {}

  static async connect(embedder: Embedder, url = process.env.WEAVIATE_URL ?? 'http://localhost:8080') {
    const { hostname, port } = new URL(url);
    const client = await weaviate.connectToLocal({ host: hostname, port: Number(port) || 8080 });
    return new WeaviateFeedbackStore(client, embedder);
  }

  async ensureCollection(): Promise<void> {
    if (await this.client.collections.exists(this.collectionName)) return;
    await this.client.collections.create({
      name: this.collectionName,
      vectorizers: weaviate.configure.vectorizer.none(),
      properties: [
        { name: 'text', dataType: 'text' },
        { name: 'reaction', dataType: 'text', skipVectorization: true, tokenization: 'field' },
        { name: 'expert', dataType: 'text', skipVectorization: true, tokenization: 'field' },
        { name: 'repo', dataType: 'text', skipVectorization: true, tokenization: 'field' },
      ],
    });
  }

  async recordExample(example: FeedbackExampleInput): Promise<void> {
    await this.ensureCollection();
    const [vector] = await this.embedder.embedDocuments([example.text]);
    const col = this.client.collections.get(this.collectionName);
    await col.data.insert({
      properties: {
        text: example.text,
        reaction: example.reaction,
        expert: example.expert,
        repo: example.repo,
      },
      vectors: vector,
    });
  }

  close() {
    return this.client.close();
  }
}
