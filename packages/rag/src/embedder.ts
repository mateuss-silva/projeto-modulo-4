import { createHash } from 'node:crypto';
import { OpenAIEmbeddings } from '@langchain/openai';

/** Port: turns text into vectors. */
export interface Embedder {
  embedDocuments(texts: string[]): Promise<number[][]>;
  embedQuery(text: string): Promise<number[]>;
}

/** Adapter: OpenAI text-embedding-3-small via LangChain. */
export class OpenAIEmbedder implements Embedder {
  private readonly impl = new OpenAIEmbeddings({ model: 'text-embedding-3-small' });
  embedDocuments(texts: string[]) {
    return this.impl.embedDocuments(texts);
  }
  embedQuery(text: string) {
    return this.impl.embedQuery(text);
  }
}

/**
 * Deterministic offline embedder (bag of hashed tokens, L2-normalised).
 * Used in tests and local dev without an API key; similar texts share tokens → similar vectors.
 */
export class HashEmbedder implements Embedder {
  constructor(private readonly dims = 256) {}

  async embedDocuments(texts: string[]) {
    return texts.map((t) => this.embed(t));
  }
  async embedQuery(text: string) {
    return this.embed(text);
  }

  private embed(text: string): number[] {
    const v = new Array<number>(this.dims).fill(0);
    for (const token of text.toLowerCase().match(/[a-z0-9_]+/g) ?? []) {
      const h = createHash('md5').update(token).digest();
      v[h.readUInt32BE(0) % this.dims] += 1;
    }
    const norm = Math.hypot(...v) || 1;
    return v.map((x) => x / norm);
  }
}

export function createEmbedder(): Embedder {
  return process.env.OPENAI_API_KEY ? new OpenAIEmbedder() : new HashEmbedder();
}
