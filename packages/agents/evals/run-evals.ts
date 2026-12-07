import { createEmbedder, WeaviateGuidelineStore, type Retriever } from '@reviewpilot/rag';
import { reviewFiles } from '../src/graph';
import { LangChainStructuredLlm, type StructuredLlm } from '../src/llm';
import { FakeLlm, FakeRetriever } from '../test/fakes';
import { goldenDataset } from './golden';
import { evaluateFindings } from './metrics';

async function main() {
  const useReal = Boolean(process.env.OPENAI_API_KEY);
  const retriever: Retriever = useReal
    ? await WeaviateGuidelineStore.connect(createEmbedder())
    : new FakeRetriever();

  let totalTp = 0;
  let totalFp = 0;
  let totalFn = 0;

  for (const c of goldenDataset) {
    const llm: StructuredLlm = useReal
      ? LangChainStructuredLlm.openai(process.env.EXPERT_MODEL ?? 'gpt-4o-mini')
      : new FakeLlm(
          c.expected.length
            ? {
                'expert:security': {
                  findings: c.expected.map((e) => ({
                    ...e,
                    title: c.name,
                    body: 'golden',
                  })),
                },
                judge: { summary: `Eval ${c.name}` },
              }
            : {},
        );

    const res = await reviewFiles(c.files, { llm, retriever });
    const m = evaluateFindings(res.findings, c.expected);
    totalTp += m.tp;
    totalFp += m.fp;
    totalFn += m.fn;
    console.log(`[${c.name}] precision=${m.precision.toFixed(2)} recall=${m.recall.toFixed(2)} f1=${m.f1.toFixed(2)}`);
  }

  const precision = totalTp + totalFp ? totalTp / (totalTp + totalFp) : 1;
  const recall = totalTp + totalFn ? totalTp / (totalTp + totalFn) : 1;
  console.log(`OVERALL (${useReal ? 'openai' : 'offline-fake'}): precision=${precision.toFixed(2)} recall=${recall.toFixed(2)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
