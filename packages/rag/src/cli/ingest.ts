import { readdir, readFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { chunkMarkdown } from '../chunk';
import { createEmbedder } from '../embedder';
import { WeaviateGuidelineStore } from '../weaviate-store';

/**
 * Usage: pnpm --filter @reviewpilot/rag ingest [guidelinesDir] [--repo owner/name] [--reset]
 * Each subfolder of guidelinesDir is a category (security, performance, ...).
 */
async function main() {
  const args = process.argv.slice(2);
  const dir = resolve(args.find((a) => !a.startsWith('--')) ?? join(__dirname, '../../../../docs/guidelines'));
  const repoIdx = args.indexOf('--repo');
  const repo = repoIdx >= 0 ? args[repoIdx + 1] : undefined;

  const store = await WeaviateGuidelineStore.connect(createEmbedder());
  if (args.includes('--reset')) await store.dropCollection().catch(() => undefined);

  let total = 0;
  for (const category of await readdir(dir)) {
    const catDir = join(dir, category);
    const files = (await readdir(catDir).catch(() => [])).filter((f) => f.endsWith('.md'));
    for (const f of files) {
      const path = join(catDir, f);
      const chunks = chunkMarkdown(await readFile(path, 'utf8'), relative(dir, path));
      total += await store.ingest(chunks, category, repo);
    }
  }
  console.log(`ingested ${total} chunks from ${dir}`);
  await store.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
