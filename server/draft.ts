import { generateText, Output } from "ai";
import { MockLanguageModelV3 } from "ai/test";
import data from "../Trace-Agent-Kit/visits.json";
import { DraftSchema, validate } from "../domain/review";
export const visits = data.visits;
export async function generate(
  v: (typeof visits)[number],
  text = JSON.stringify(v.draft),
) {
  const model = new MockLanguageModelV3({
    doGenerate: async () => ({
      content: [{ type: "text", text }],
      finishReason: { unified: "stop", raw: "stop" },
      usage: {
        inputTokens: { total: 0, noCache: 0, cacheRead: 0, cacheWrite: 0 },
        outputTokens: { total: 0, text: 0, reasoning: 0 },
      },
      warnings: [],
    }),
  });
  const { output } = await generateText({
    model,
    output: Output.object({ schema: DraftSchema }),
    maxRetries: 0,
    prompt: "Return the synthetic visit draft.",
  });
  return validate(output, v);
}
