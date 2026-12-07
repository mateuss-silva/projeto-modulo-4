export interface Chunk {
  text: string;
  source: string;
  heading: string;
}

const MAX_CHARS = 1500;

/** Splits markdown by headings (##, ###); oversize sections are split by paragraphs. */
export function chunkMarkdown(markdown: string, source: string): Chunk[] {
  const sections: { heading: string; lines: string[] }[] = [];
  let current = { heading: '', lines: [] as string[] };
  for (const line of markdown.split('\n')) {
    const m = /^#{1,3}\s+(.*)/.exec(line);
    if (m) {
      if (current.lines.join('').trim()) sections.push(current);
      current = { heading: m[1].trim(), lines: [] };
    } else {
      current.lines.push(line);
    }
  }
  if (current.lines.join('').trim()) sections.push(current);

  return sections.flatMap(({ heading, lines }) =>
    splitBySize(lines.join('\n').trim()).map((body) => ({
      text: heading ? `${heading}\n${body}` : body,
      source,
      heading,
    })),
  );
}

function splitBySize(text: string): string[] {
  if (text.length <= MAX_CHARS) return [text];
  const parts: string[] = [];
  let buf = '';
  for (const p of text.split(/\n{2,}/)) {
    if (buf && buf.length + p.length > MAX_CHARS) {
      parts.push(buf.trim());
      buf = '';
    }
    buf += p + '\n\n';
  }
  if (buf.trim()) parts.push(buf.trim());
  return parts;
}
