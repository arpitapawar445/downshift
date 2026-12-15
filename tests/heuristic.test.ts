import { describe, expect, it } from "vitest";
import { getModel } from "@/lib/engine/models";
import { intakeLineSchema } from "@/lib/engine/schema";
import { parseWithRules } from "@/lib/intake/heuristic";

function firstLine(description: string) {
  const out = parseWithRules(description);
  if (!out.ok) throw new Error(`expected rules to parse: ${out.message}`);
  const line = out.lines[0];
  if (!line) throw new Error("expected at least one line");
  return line;
}

describe("rule-based intake fallback", () => {
  it("turns a concrete sentence into a valid line with the volume it stated", () => {
    const out = parseWithRules(
      "We run a support bot on GPT-6.2 Sol doing about 40k chats a month, 2k token prompt, 400 output tokens, shared system prompt, good enough quality.",
    );
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    expect(out.lines).toHaveLength(1);
    const line = out.lines[0]!;
    expect(line.task).toBe("chat");
    expect(line.provider).toBe("openai");
    expect(line.modelId).toBe("gpt-6.2-sol");
    expect(line.requestsPerMonth).toBe(40_000);
    expect(line.inputTokens).toBe(2_000);
    expect(line.outputTokens).toBe(400);
    expect(line.cacheablePrefixPct).toBeGreaterThan(0);
    expect(line.quality).toBe("good_enough");
  });

  it("splits two kinds of work into two lines", () => {
    const out = parseWithRules(
      "A support assistant answers 30k tickets a month. We also summarise 4k meeting transcripts nightly with Claude Sonnet.",
    );
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    expect(out.lines.map((line) => line.task)).toEqual(["chat", "summarization"]);
    expect(out.lines[1]!.provider).toBe("anthropic");
    expect(out.lines[1]!.batchablePct).toBeGreaterThan(0);
  });

  it("maps explicit quality language to the engine's quality bar", () => {
    const frontier = parseWithRules(
      "Claude Opus 5.5 handles code review on 900 pull requests a month, must stay frontier.",
    );
    const cheap = parseWithRules(
      "Classification of 120k support tickets a month with whatever is cheapest.",
    );
    expect(frontier.ok && frontier.lines[0]!.quality).toBe("frontier");
    expect(cheap.ok && cheap.lines[0]!.quality).toBe("cheapest");
  });

  it("picks a real catalog model on the line's own provider", () => {
    const line = firstLine(
      "Gemini 3.8 Flash answers 25k RAG questions a month from our knowledge base.",
    );
    expect(line.provider).toBe("google");
    const model = getModel(line.modelId);
    expect(model?.provider).toBe(line.provider);
  });

  it("every line passes the same schema the model output must pass", () => {
    const out = parseWithRules(
      "Nightly batch tags 200k support tickets with GPT-6 Luna. A chat assistant handles 50k conversations. Agents use tools across 2k workflows.",
    );
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    for (const line of out.lines) {
      const parsed = intakeLineSchema.safeParse(line);
      expect(parsed.success, JSON.stringify(parsed.error?.issues)).toBe(true);
      const model = getModel(line.modelId);
      expect(model).toBeTruthy();
    }
  });

  it("refuses text with no workload instead of guessing", () => {
    const out = parseWithRules("hello there, just looking around this site thanks");
    expect(out.ok).toBe(false);
  });

  it("marks every defaulted field as inferred and contains no prices", () => {
    const line = firstLine("A chatbot answers customer questions");
    expect(line.inferred).toEqual(
      expect.arrayContaining([
        "label",
        "provider",
        "modelId",
        "requestsPerMonth",
        "inputTokens",
        "outputTokens",
        "quality",
        "cacheablePrefixPct",
        "batchablePct",
      ]),
    );
    expect(Object.keys(line)).not.toEqual(
      expect.arrayContaining(["prices", "baselineMonthly", "saving"]),
    );
  });
});
