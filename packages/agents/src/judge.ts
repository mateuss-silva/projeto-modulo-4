import { parsePatch } from './patch';
import { ChangedFile, Finding, SEVERITIES } from './types';

const rank = (s: Finding['severity']) => SEVERITIES.indexOf(s);

/**
 * Deterministic part of the Judge:
 * 1. drops findings on files/lines not added in the diff (hallucination guard);
 * 2. deduplicates by file:line keeping the most severe (merging expert names);
 * 3. sorts by severity, then file, then line.
 */
export function judgeFindings(findings: Finding[], files: ChangedFile[]): Finding[] {
  const valid = new Map(files.filter((f) => f.patch).map((f) => [f.path, parsePatch(f.patch!).addedLines]));

  const byLocation = new Map<string, Finding>();
  for (const f of findings) {
    if (!valid.get(f.file)?.has(f.line)) continue;
    const key = `${f.file}:${f.line}`;
    const prev = byLocation.get(key);
    if (!prev) {
      byLocation.set(key, f);
    } else {
      const [keep, other] = rank(f.severity) < rank(prev.severity) ? [f, prev] : [prev, f];
      byLocation.set(key, { ...keep, expert: [...new Set([keep.expert, other.expert])].join('+') });
    }
  }

  return [...byLocation.values()].sort(
    (a, b) => rank(a.severity) - rank(b.severity) || a.file.localeCompare(b.file) || a.line - b.line,
  );
}

/** Fallback summary used when the LLM summary is unavailable. */
export function summarizeFindings(findings: Finding[]): string {
  if (!findings.length) return '✅ **ReviewPilot**: nenhum problema encontrado.';
  const count = (s: string) => findings.filter((f) => f.severity === s).length;
  return [
    '## 🤖 ReviewPilot',
    `| blocker | major | minor |\n|---|---|---|\n| ${count('blocker')} | ${count('major')} | ${count('minor')} |`,
    '',
    ...findings.slice(0, 10).map((f) => `- **${f.severity}** \`${f.file}:${f.line}\` ${f.title} _(${f.expert})_`),
  ].join('\n');
}
