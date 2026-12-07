import { describe, expect, it } from 'vitest';
import { createTraceRecorder, NoopTraceRecorder } from './langfuse';
import { createLogger, initTelemetry } from './otel';

describe('observability', () => {
  it('returns NoopTraceRecorder when Langfuse keys are absent', async () => {
    delete process.env.LANGFUSE_PUBLIC_KEY;
    delete process.env.LANGFUSE_SECRET_KEY;
    const recorder = createTraceRecorder();
    expect(recorder).toBeInstanceOf(NoopTraceRecorder);
    await recorder.recordReview({ name: 'review-pr', durationMs: 42 });
    expect((recorder as NoopTraceRecorder).recorded).toHaveLength(1);
  });

  it('creates a pino logger and a safe no-op telemetry handle without endpoint', async () => {
    delete process.env.OTEL_EXPORTER_OTLP_ENDPOINT;
    const log = createLogger('test-svc');
    expect(typeof log.info).toBe('function');
    const tel = initTelemetry('test-svc');
    await expect(tel.shutdown()).resolves.toBeUndefined();
  });
});
