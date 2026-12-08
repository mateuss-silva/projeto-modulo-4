import { Annotation, END, START, StateGraph } from '@langchain/langgraph';
import { z } from 'zod';
import { defaultExperts, Expert } from './experts';
import { ExpertDeps, runExpert } from './experts/run-expert';
import { judgeFindings, summarizeFindings } from './judge';
import type { StructuredLlm } from './llm';
import type { ChangedFile, ExpertMetric, Finding, ReviewResult } from './types';

const MAX_ADDITIONS_PER_FILE = 400;
const IGNORED = /(^|\/)(pnpm-lock\.yaml|package-lock\.json|yarn\.lock)$|\.(png|jpe?g|gif|svg|lock|min\.js)$/;

const ReviewState = Annotation.Root({
  files: Annotation<ChangedFile[]>,
  experts: Annotation<string[]>,
  findings: Annotation<Finding[]>,
  expertMetrics: Annotation<ExpertMetric[]>,
  summary: Annotation<string>,
});

export interface ReviewGraphDeps extends ExpertDeps {
  /** Stronger model for the Judge summary; defaults to `llm`. */
  judgeLlm?: StructuredLlm;
  experts?: Expert[];
  logger?: { warn(obj: unknown, msg?: string): void };
}

const SummarySchema = z.object({ summary: z.string() });

/** route → experts (parallel) → judge */
export function buildReviewGraph(deps: ReviewGraphDeps) {
  const experts = deps.experts ?? defaultExperts;

  const route = async (s: typeof ReviewState.State) => {
    const files = s.files.filter((f) => f.status !== 'removed' && f.additions <= MAX_ADDITIONS_PER_FILE && !IGNORED.test(f.path));
    return { files, experts: experts.filter((e) => files.some((f) => e.appliesTo(f))).map((e) => e.name) };
  };

  const runExperts = async (s: typeof ReviewState.State) => {
    const selected = experts.filter((e) => s.experts.includes(e.name));
    const metrics: ExpertMetric[] = [];
    const results = await Promise.allSettled(
      selected.map(async (e) => {
        const t0 = Date.now();
        try {
          const out = await runExpert(e, s.files, deps);
          metrics.push({ expert: e.name, durationMs: Date.now() - t0, findingsCount: out.length, status: 'ok' });
          return out;
        } catch (err) {
          metrics.push({ expert: e.name, durationMs: Date.now() - t0, findingsCount: 0, status: 'error' });
          throw err;
        }
      }),
    );
    results.forEach((r, i) => {
      if (r.status === 'rejected') deps.logger?.warn({ expert: selected[i].name, err: String(r.reason) }, 'expert failed');
    });
    return {
      findings: results.flatMap((r) => (r.status === 'fulfilled' ? r.value : [])),
      expertMetrics: metrics,
    };
  };

  const judge = async (s: typeof ReviewState.State) => {
    const findings = judgeFindings(s.findings, s.files);
    const fallback = summarizeFindings(findings);
    if (!findings.length) return { findings, summary: fallback };
    try {
      const { summary } = await (deps.judgeLlm ?? deps.llm).generate(
        SummarySchema,
        'You are the lead reviewer. Write a concise PR review summary in Portuguese (markdown, max 8 lines): overall risk, top issues, and whether it is safe to merge. Do not invent issues beyond the list.',
        JSON.stringify(findings.map(({ file, line, severity, title, expert }) => ({ file, line, severity, title, expert }))),
        'judge',
      );
      return { findings, summary: `## 🤖 ReviewPilot\n${summary}` };
    } catch (err) {
      deps.logger?.warn({ err: String(err) }, 'judge summary failed, using fallback');
      return { findings, summary: fallback };
    }
  };

  return new StateGraph(ReviewState)
    .addNode('route', route)
    .addNode('run_experts', runExperts)
    .addNode('judge', judge)
    .addEdge(START, 'route')
    .addEdge('route', 'run_experts')
    .addEdge('run_experts', 'judge')
    .addEdge('judge', END)
    .compile();
}

export async function reviewFiles(files: ChangedFile[], deps: ReviewGraphDeps): Promise<ReviewResult> {
  const out = await buildReviewGraph(deps).invoke({
    files,
    experts: [],
    findings: [],
    expertMetrics: [],
    summary: '',
  });
  return { findings: out.findings, summary: out.summary, expertMetrics: out.expertMetrics };
}
