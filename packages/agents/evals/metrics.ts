import type { Finding, Severity } from '../src/types';

export interface ExpectedFinding {
  file: string;
  line: number;
  severity: Severity;
}

export interface EvalMetrics {
  tp: number;
  fp: number;
  fn: number;
  precision: number;
  recall: number;
  f1: number;
}

/** Computes precision, recall and F1 matching findings by file + line. */
export function evaluateFindings(predicted: Finding[], expected: ExpectedFinding[]): EvalMetrics {
  const expKeys = new Set(expected.map((e) => `${e.file}:${e.line}`));
  const predKeys = new Set(predicted.map((p) => `${p.file}:${p.line}`));

  let tp = 0;
  for (const k of predKeys) {
    if (expKeys.has(k)) tp++;
  }
  const fp = predKeys.size - tp;
  const fn = expKeys.size - tp;

  const precision = predKeys.size ? tp / predKeys.size : expected.length === 0 ? 1 : 0;
  const recall = expKeys.size ? tp / expKeys.size : predicted.length === 0 ? 1 : 0;
  const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0;

  return { tp, fp, fn, precision, recall, f1 };
}
