export interface ParsedPatch {
  /** Line numbers (new file) that were added in this patch. */
  addedLines: Set<number>;
  /** Patch rendered for the LLM: added lines prefixed with "L<n> +". */
  annotated: string;
}

const HUNK = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/;

/** Parses a GitHub unified-diff `patch` to know which new-file lines may receive comments. */
export function parsePatch(patch: string): ParsedPatch {
  const addedLines = new Set<number>();
  const out: string[] = [];
  let newLine = 0;

  for (const raw of patch.split('\n')) {
    const hunk = HUNK.exec(raw);
    if (hunk) {
      newLine = Number(hunk[1]);
      out.push(raw);
    } else if (raw.startsWith('+')) {
      addedLines.add(newLine);
      out.push(`L${newLine} ${raw}`);
      newLine++;
    } else if (raw.startsWith('-')) {
      out.push(`     ${raw}`);
    } else if (!raw.startsWith('\\')) {
      out.push(`L${newLine}  ${raw.slice(1)}`);
      newLine++;
    }
  }
  return { addedLines, annotated: out.join('\n') };
}
