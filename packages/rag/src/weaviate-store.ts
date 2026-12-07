import weaviate, { Filters, WeaviateClient } from 'weaviate-client';
import type { Chunk } from './chunk';
import type { Embedder } from './embedder';

export interface GuidelineDoc {
  text: string;
  source: string;
  category: string;
  score?: number;
}

export interface SearchOptions {
  category?: string;
  repo?: string;
  limit?: number;
  /** 0 = pure BM25, 1 = pure vector. */
  alpha?: number;
}

/** Port used by agents to fetch context. */
export interface Retriever {
  search(query: string, opts?: SearchOptions): Promise<GuidelineDoc[]>;
}

export const GUIDELINE_COLLECTION = 'Guideline';
const GLOBAL_REPO = '*';

/** Adapter: Weaviate collection with self-provided vectors and hybrid search. */
export class WeaviateGuidelineStore implements Retriever {
  constructor(
    private readonly client: WeaviateClient,
    private readonly embedder: Embedder,
    private readonly collectionName = GUIDELINE_COLLECTION,
  ) {}

  static async connect(embedder: Embedder, url = process.env.WEAVIATE_URL ?? 'http://localhost:8080', collectionName?: string) {
    const { hostname, port } = new URL(url);
    const client = await weaviate.connectToLocal({ host: hostname, port: Number(port) || 8080 });
    return new WeaviateGuidelineStore(client, embedder, collectionName);
  }

  async ensureCollection(): Promise<void> {
    if (await this.client.collections.exists(this.collectionName)) return;
    await this.client.collections.create({
      name: this.collectionName,
      vectorizers: weaviate.configure.vectorizer.none(),
      properties: [
        { name: 'text', dataType: 'text' },
        { name: 'source', dataType: 'text', skipVectorization: true, tokenization: 'field' },
        { name: 'category', dataType: 'text', skipVectorization: true, tokenization: 'field' },
        { name: 'repo', dataType: 'text', skipVectorization: true, tokenization: 'field' },
      ],
    });
  }

  async dropCollection(): Promise<void> {
    await this.client.collections.delete(this.collectionName);
  }

  async ingest(chunks: Chunk[], category: string, repo = GLOBAL_REPO): Promise<number> {
    if (!chunks.length) return 0;
    await this.ensureCollection();
    const vectors = await this.embedder.embedDocuments(chunks.map((c) => c.text));
    const col = this.client.collections.get(this.collectionName);
    const res = await col.data.insertMany(
      chunks.map((c, i) => ({
        properties: { text: c.text, source: c.source, category, repo },
        vectors: vectors[i],
      })),
    );
    if (res.hasErrors) throw new Error(`Weaviate insert errors: ${JSON.stringify(res.errors)}`);
    return chunks.length;
  }

  async search(query: string, opts: SearchOptions = {}): Promise<GuidelineDoc[]> {
    const col = this.client.collections.get(this.collectionName);
    const filters = [];
    if (opts.category) filters.push(col.filter.byProperty('category').equal(opts.category));
    if (opts.repo) filters.push(col.filter.byProperty('repo').containsAny([opts.repo, GLOBAL_REPO]));

    const res = await col.query.hybrid(query, {
      vector: await this.embedder.embedQuery(query),
      alpha: opts.alpha ?? 0.5,
      limit: opts.limit ?? 4,
      filters: filters.length ? Filters.and(...filters) : undefined,
      returnMetadata: ['score'],
    });
    return res.objects.map((o) => ({
      text: String(o.properties.text),
      source: String(o.properties.source),
      category: String(o.properties.category),
      score: o.metadata?.score,
    }));
  }

  close() {
    return this.client.close();
  }
}
