import type { Retriever } from '@reviewpilot/rag';
import type { StructuredLlm } from '../llm';
import { parsePatch } from '../patch';
import { ChangedFile, Finding, LlmFindingsSchema } from '../types';
import type { Expert } from './index';

export interface ExpertDeps {
  llm: StructuredLlm;
  retriever: Retriever;
}

const MAX_PATCH_CHARS = 12_000;

export function buildSystemPrompt(expert: Expert, guidelines: string): string {
  return [
    `You are a senior code reviewer specialised in ${expert.focus}.`,
    'Review ONLY the diff provided. Comment only on lines marked "L<n> +" (added lines) and use that exact number.',
    'Report only real, actionable problems in your speciality; return an empty list if there are none. Do not praise.',
    'When a team guideline supports the finding, cite its source in `guideline`.',
    '',
    '## Team guidelines (retrieved)',
    guidelines || '(none found)',
  ].join('\n');
}

/** Runs one expert over the files it applies to: RAG retrieval → single structured LLM call. */
export async function runExpert(expert: Expert, files: ChangedFile[], deps: ExpertDeps): Promise<Finding[]> {
  const relevant = files.filter((f) => f.patch && expert.appliesTo(f));
  if (!relevant.length) return [];

  const diff = relevant
    .map((f) => `### File: ${f.path}\n${parsePatch(f.patch!).annotated}`)
    .join('\n\n')
    .slice(0, MAX_PATCH_CHARS);

  const addedCode = relevant
    .flatMap((f) => f.patch!.split('\n').filter((l) => l.startsWith('+')))
    .join(' ')
    .slice(0, 500);
  const docs = await deps.retriever.search(`${expert.focus} ${addedCode}`, { category: expert.category, limit: 4 });
  const guidelines = docs.map((d) => `[${d.source}]\n${d.text}`).join('\n\n');

  const { findings } = await deps.llm.generate(
    LlmFindingsSchema,
    buildSystemPrompt(expert, guidelines),
    diff,
    `expert:${expert.name}`,
  );
  return findings.map((f) => ({ ...f, expert: expert.name }));
}
