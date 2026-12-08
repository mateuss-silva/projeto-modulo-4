import { Langfuse } from 'langfuse';

export interface ExpertSpanInput {
  expert: string;
  durationMs: number;
  findingsCount: number;
  status: 'ok' | 'error';
}

export interface ReviewTraceInput {
  name: string;
  metadata?: Record<string, unknown>;
  input?: unknown;
  output?: unknown;
  durationMs?: number;
  expertSpans?: ExpertSpanInput[];
}

/** Port for LLM/agent tracing (Langfuse in prod, Noop in tests/local without keys). */
export interface TraceRecorder {
  recordReview(trace: ReviewTraceInput): Promise<void>;
  shutdown(): Promise<void>;
}

export class NoopTraceRecorder implements TraceRecorder {
  readonly recorded: ReviewTraceInput[] = [];
  async recordReview(trace: ReviewTraceInput): Promise<void> {
    this.recorded.push(trace);
  }
  async shutdown(): Promise<void> {}
}

export class LangfuseTraceRecorder implements TraceRecorder {
  private readonly client: Langfuse;

  constructor(publicKey: string, secretKey: string, baseUrl?: string) {
    this.client = new Langfuse({ publicKey, secretKey, baseUrl });
  }

  async recordReview(trace: ReviewTraceInput): Promise<void> {
    const root = this.client.trace({
      name: trace.name,
      metadata: { ...trace.metadata, durationMs: trace.durationMs },
      input: trace.input,
      output: trace.output,
    });
    for (const s of trace.expertSpans ?? []) {
      root.span({
        name: `expert:${s.expert}`,
        metadata: { durationMs: s.durationMs, findingsCount: s.findingsCount, status: s.status },
      });
    }
    await this.client.flushAsync();
  }

  async shutdown(): Promise<void> {
    await this.client.shutdownAsync();
  }
}

export function createTraceRecorder(): TraceRecorder {
  const publicKey = process.env.LANGFUSE_PUBLIC_KEY;
  const secretKey = process.env.LANGFUSE_SECRET_KEY;
  if (publicKey && secretKey) {
    return new LangfuseTraceRecorder(publicKey, secretKey, process.env.LANGFUSE_HOST);
  }
  return new NoopTraceRecorder();
}
