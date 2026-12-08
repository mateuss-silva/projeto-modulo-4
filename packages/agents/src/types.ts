import { z } from 'zod';

export interface ChangedFile {
  path: string;
  status: 'added' | 'modified' | 'removed' | 'renamed' | string;
  patch?: string;
  additions: number;
}

export const SEVERITIES = ['blocker', 'major', 'minor'] as const;
export type Severity = (typeof SEVERITIES)[number];

/** Schema the LLM must fill (structured output). */
export const LlmFindingsSchema = z.object({
  findings: z.array(
    z.object({
      file: z.string().describe('File path exactly as given'),
      line: z.number().int().describe('Line number (Lnn) of an ADDED line in the new file'),
      severity: z.enum(SEVERITIES),
      title: z.string().describe('Short title, max 80 chars'),
      body: z.string().describe('Explanation and concrete suggestion'),
      guideline: z.string().optional().describe('Source of the guideline used, if any'),
    }),
  ),
});
export type LlmFindings = z.infer<typeof LlmFindingsSchema>;

export type Finding = LlmFindings['findings'][number] & { expert: string };

export interface ExpertMetric {
  expert: string;
  durationMs: number;
  findingsCount: number;
  status: 'ok' | 'error';
}

export interface ReviewResult {
  findings: Finding[];
  summary: string;
  expertMetrics?: ExpertMetric[];
}
