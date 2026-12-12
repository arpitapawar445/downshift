import { describe, expect, it } from "vitest";
import { parseWorkload, validateIntake } from "@/lib/engine/schema";

const validModelJson = {
  lines: [
    {
      label: "Support chat",
      provider: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 40000,
      inputTokens: 1800,
      outputTokens: 350,
      task: "chat",
      quality: "good_enough",
      cacheablePrefixPct: 65,
      batchablePct: 0,
      inferred: ["inputTokens", "outputTokens"],
    },
    {
      label: "Nightly ticket tagging",
      provider: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 200000,
      inputTokens: 600,
      outputTokens: 20,
      task: "classification",
      quality: "cheapest",
      cacheablePrefixPct: 10,
      batchablePct: 95,
      inferred: ["batchablePct"],
    },
  ],
  summary: "Two lines: a chat assistant and a nightly tagging job.",
};

describe("intake output validation", () => {
  it("accepts well-formed structured output and keeps the inferred flags", () => {
    const result = validateIntake(validModelJson);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.lines).toHaveLength(2);
    expect(result.lines[0]!.inferred).toContain("inputTokens");
    expect(result.lines[1]!.batchablePct).toBe(95);
    expect(result.lines[0]!.modelId).toBe("gpt-6.3-astra");
  });

  it("rejects output with a field of the wrong type instead of guessing", () => {
    const broken = structuredClone(validModelJson) as Record<string, unknown>;
    (broken.lines as Array<Record<string, unknown>>)[0]!.requestsPerMonth = "about forty thousand";
    const result = validateIntake(broken);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.some((e) => e.path.includes("requestsPerMonth"))).toBe(true);
  });

  it("rejects out-of-range numbers rather than letting them into the maths", () => {
    const broken = structuredClone(validModelJson) as Record<string, unknown>;
    (broken.lines as Array<Record<string, unknown>>)[0]!.cacheablePrefixPct = 140;
    const result = validateIntake(broken);
    expect(result.ok).toBe(false);
  });

  it("rejects an empty line list", () => {
    expect(validateIntake({ lines: [] }).ok).toBe(false);
  });

  it("maps an unknown model to the provider's mid-tier model and flags it", () => {
    const payload = structuredClone(validModelJson) as Record<string, unknown>;
    (payload.lines as Array<Record<string, unknown>>)[0]!.modelId = "gpt-7-imaginary";
    const result = validateIntake(payload);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.lines[0]!.modelId).toBe("gpt-6.2-sol");
    expect(result.lines[0]!.inferred).toContain("modelId");
    expect(result.lines[0]!.resolvedNote).toContain("gpt-7-imaginary");
  });

  it("rejects an unknown provider", () => {
    const payload = structuredClone(validModelJson) as Record<string, unknown>;
    (payload.lines as Array<Record<string, unknown>>)[0]!.provider = "cohere";
    expect(validateIntake(payload).ok).toBe(false);
  });
});

describe("manual workload validation", () => {
  const valid = {
    lines: [
      {
        label: "Support chat",
        provider: "anthropic",
        modelId: "claude-sonnet-5.5",
        requestsPerMonth: 50000,
        inputTokens: 2000,
        outputTokens: 400,
        task: "chat",
        quality: "good_enough",
        cacheablePrefixPct: 60,
        batchablePct: 0,
      },
    ],
  };

  it("accepts a valid manual workload", () => {
    const result = parseWorkload(valid);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.lines[0]!.id).toBe("line-1");
  });

  it("catches a model that does not belong to the selected provider", () => {
    const bad = structuredClone(valid);
    bad.lines[0]!.provider = "openai";
    const result = parseWorkload(bad);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === "lines.0.provider")).toBe(true);
    }
  });

  it("requires at least one line", () => {
    expect(parseWorkload({ lines: [] }).ok).toBe(false);
  });
});
