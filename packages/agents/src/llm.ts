import { ChatOpenAI } from '@langchain/openai';
import type { ZodType } from 'zod';

/** Port: an LLM capable of returning data validated by a Zod schema. */
export interface StructuredLlm {
  generate<T>(schema: ZodType<T>, system: string, user: string, runName?: string): Promise<T>;
}

/** Adapter: any LangChain chat model with tool-calling / structured output. */
export class LangChainStructuredLlm implements StructuredLlm {
  constructor(private readonly model: ChatOpenAI) {}

  static openai(model = process.env.EXPERT_MODEL ?? 'gpt-4o-mini') {
    return new LangChainStructuredLlm(new ChatOpenAI({ model, temperature: 0 }));
  }

  async generate<T>(schema: ZodType<T>, system: string, user: string, runName?: string): Promise<T> {
    const structured = this.model.withStructuredOutput(schema as ZodType<any>);
    const result = await structured.invoke(
      [
        ['system', system],
        ['human', user],
      ],
      { runName },
    );
    return result as T;
  }
}
