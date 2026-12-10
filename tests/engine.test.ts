import { describe, expect, it } from "vitest";
import {
  ROUTING_SPLIT,
  computeLine,
  computeReport,
  costForModel,
  standardCost,
} from "@/lib/engine/compute";
import { requireModel } from "@/lib/engine/models";
import { LEVER_ORDER, type WorkloadLine } from "@/lib/engine/types";

function line(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "line-1",
    label: "Support chat",
    provider: "openai",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 100_000,
    inputTokens: 1000,
    outputTokens: 500,
    task: "chat",
    quality: "good_enough",
    cacheablePrefixPct: 0,
    batchablePct: 0,
    ...overrides,
  };
}

const opts = (overrides: Partial<Parameters<typeof costForModel>[4]> = {}) => ({
  cache: false,
  batch: false,
  prefixShare: 0,
  batchShare: 0,
  requestsPerHour: 100_000 / 730,
  ...overrides,
});

describe("baseline cost", () => {
  it("charges list price on input and output independently", () => {
    // GPT-6.3 Astra: $8/1M in, $40/1M out.
    // 100k requests × (1,000 in + 500 out)
    const result = computeLine(line());
    expect(result.baselineMonthly).toBeCloseTo(800 + 2000, 6);
    expect(result.currentModel.id).toBe("gpt-6.3-astra");
  });

  it("keeps the current model when it is already the cheapest that clears the bar", () => {
    const result = computeLine(
      line({ modelId: "ministral-3-8b", quality: "cheapest", task: "chat" }),
    );
    expect(result.downgraded).toBe(false);
    expect(result.recommendedModel.id).toBe("ministral-3-8b");
    expect(result.steps[0]!.saving).toBe(0);
  });

  it("does downgrade when a cheaper model clears the same bar", () => {
    const result = computeLine(
      line({ modelId: "deepseek-flash", quality: "good_enough", task: "chat" }),
    );
    expect(result.downgraded).toBe(true);
    expect(standardCost(result.recommendedModel, result.line)).toBeLessThan(
      result.baselineMonthly,
    );
  });
});

describe("downgrade selection", () => {
  it("never recommends a sub-frontier model when the bar is frontier", () => {
    const result = computeLine(line({ quality: "frontier" }));
    expect(result.recommendedModel.quality.chat).toBe(4);
    // Paying $8/$40 for frontier quality is a choice, not a requirement.
    expect(result.downgraded).toBe(true);
    expect(result.baselineMonthly).toBeGreaterThan(result.optimisedMonthly);
  });

  it("picks the cheapest model that meets the bar, not merely a cheaper one", () => {
    const result = computeLine(
      line({ quality: "cheapest", task: "classification" }),
    );
    const candidate = result.recommendedModel;
    const candidateCost = standardCost(candidate, result.line);
    for (const id of ["gpt-6-luna", "claude-haiku-5.5", "gemini-3.5-flash-lite"]) {
      const model = requireModel(id);
      if (model.quality.classification >= 2) {
        expect(candidateCost).toBeLessThanOrEqual(standardCost(model, result.line) + 1e-9);
      }
    }
  });
});

describe("lever interaction — no double counting", () => {
  const scenarios: WorkloadLine[] = [
    line({ cacheablePrefixPct: 60, batchablePct: 40 }),
    line({ modelId: "gpt-6.2-sol", quality: "frontier", cacheablePrefixPct: 80, batchablePct: 25 }),
    line({ modelId: "claude-sonnet-5.5", task: "summarization", quality: "good_enough", cacheablePrefixPct: 35, batchablePct: 90 }),
    line({ modelId: "mistral-small-4-0", task: "classification", quality: "cheapest", cacheablePrefixPct: 10, batchablePct: 0 }),
    line({ modelId: "gemini-4-carbon", task: "agentic", quality: "frontier", cacheablePrefixPct: 0, batchablePct: 100 }),
    line({ modelId: "qwen4-max", task: "code", quality: "good_enough", cacheablePrefixPct: 55, batchablePct: 15 }),
  ];

  it("sums lever savings to exactly the total saving", () => {
    for (const scenario of scenarios) {
      const result = computeLine(scenario);
      const stepSum = result.steps.reduce((total, step) => total + step.saving, 0);
      expect(stepSum).toBeCloseTo(result.savingMonthly, 6);
      expect(stepSum).toBeCloseTo(
        result.baselineMonthly - result.optimisedMonthly,
        6,
      );
    }
  });

  it("computes caching on the recommended model, never the replaced one", () => {
    const workload = line({
      modelId: "gpt-6.3-astra",
      quality: "cheapest",
      cacheablePrefixPct: 50,
      batchablePct: 0,
    });
    const result = computeLine(workload);
    expect(result.downgraded).toBe(true);

    const cacheStep = result.steps.find((step) => step.lever === "caching")!;
    const primary = result.recommendedModel;
    const withCache = costForModel(
      primary,
      workload.requestsPerMonth,
      workload.inputTokens,
      workload.outputTokens,
      opts({ cache: true, prefixShare: 0.5 }),
    ).total;
    const withoutCache = costForModel(
      primary,
      workload.requestsPerMonth,
      workload.inputTokens,
      workload.outputTokens,
      opts({ cache: false }),
    ).total;

    // Routing is on by default for chat, so the cache step is measured on the
    // mixed traffic. When routing happens the cache saving must be smaller than
    // the whole-line figure; when it doesn't, it must match exactly.
    if (result.routed) {
      expect(cacheStep.saving).toBeLessThan(withoutCache - withCache);
    } else {
      expect(cacheStep.saving).toBeCloseTo(withoutCache - withCache, 6);
    }

    // The classic double-count: claiming cache savings at Astra's $0.40/1M
    // while the line has already moved to a cheaper model.
    const wrongModel = costForModel(
      requireModel("gpt-6.3-astra"),
      workload.requestsPerMonth,
      workload.inputTokens,
      workload.outputTokens,
      opts({ cache: true, prefixShare: 0.5 }),
    ).total;
    const wrongBaseline = result.baselineMonthly;
    expect(cacheStep.saving).not.toBeCloseTo(wrongBaseline - wrongModel, 6);
  });

  it("counts nothing for caching when there is no repeated prefix", () => {
    const result = computeLine(line({ cacheablePrefixPct: 0, batchablePct: 0 }));
    const cacheStep = result.steps.find((step) => step.lever === "caching")!;
    expect(cacheStep.saving).toBe(0);
    expect(cacheStep.applied).toBe(false);
  });

  it("counts nothing for caching when the model publishes no cache rate", () => {
    const result = computeLine(
      line({ modelId: "ministral-3-8b", quality: "cheapest", cacheablePrefixPct: 90 }),
    );
    const cacheStep = result.steps.find((step) => step.lever === "caching")!;
    expect(result.recommendedModel.prices.cacheReadPerM).toBeNull();
    expect(cacheStep.saving).toBe(0);
  });

  it("counts nothing for batch when no traffic can wait", () => {
    const result = computeLine(line({ batchablePct: 0, cacheablePrefixPct: 0 }));
    const batchStep = result.steps.find((step) => step.lever === "batch")!;
    expect(batchStep.saving).toBe(0);
  });

  it("gives low-traffic workloads far less caching benefit than high-traffic ones", () => {
    const low = computeLine(
      line({ modelId: "gpt-6.2-sol", requestsPerMonth: 800, cacheablePrefixPct: 80 }),
    );
    const high = computeLine(
      line({ modelId: "gpt-6.2-sol", requestsPerMonth: 2_000_000, cacheablePrefixPct: 80 }),
    );
    const lowPct = low.steps.find((s) => s.lever === "caching")!.saving / low.baselineMonthly;
    const highPct = high.steps.find((s) => s.lever === "caching")!.saving / high.baselineMonthly;
    expect(lowPct).toBeLessThan(highPct);
  });

  it("takes the Meterline discount off what is left, not off the original bill", () => {
    const result = computeLine(line({ cacheablePrefixPct: 50, batchablePct: 50 }));
    const committed = result.steps.find((step) => step.lever === "committed")!;
    const before = result.steps.find((step) => step.lever === "batch")!.costAfter;
    expect(committed.saving).toBeCloseTo(before * 0.2, 6);
    expect(committed.costAfter).toBeCloseTo(before * 0.8, 6);
  });
});

describe("routing", () => {
  it("only routes when the target is genuinely cheaper", () => {
    const result = computeLine(
      line({ modelId: "deepseek-flash", quality: "good_enough", task: "chat" }),
    );
    const routing = result.steps.find((step) => step.lever === "routing")!;
    if (result.routed) expect(routing.saving).toBeGreaterThan(0);
    else expect(routing.saving).toBe(0);
  });

  it("uses the documented split for each task type", () => {
    for (const task of Object.keys(ROUTING_SPLIT) as Array<keyof typeof ROUTING_SPLIT>) {
      const split = ROUTING_SPLIT[task];
      expect(split).toBeGreaterThan(0);
      expect(split).toBeLessThan(1);
    }
    expect(ROUTING_SPLIT.agentic).toBeLessThan(ROUTING_SPLIT.chat);
    expect(ROUTING_SPLIT.classification).toBeGreaterThan(ROUTING_SPLIT.chat);
  });
});

describe("report totals", () => {
  const workload = {
    lines: [
      line({ cacheablePrefixPct: 60, batchablePct: 30 }),
      line({
        id: "line-2",
        label: "Nightly tagging",
        provider: "openai",
        modelId: "gpt-6.3-astra",
        requestsPerMonth: 200_000,
        inputTokens: 800,
        outputTokens: 40,
        task: "classification",
        quality: "cheapest",
        cacheablePrefixPct: 20,
        batchablePct: 100,
      }),
    ],
  };

  it("adds the lines up and annualises correctly", () => {
    const report = computeReport(workload);
    expect(report.totals.baselineMonthly).toBeCloseTo(
      report.lines.reduce((t, l) => t + l.baselineMonthly, 0),
      6,
    );
    expect(report.totals.savingAnnual).toBeCloseTo(report.totals.savingMonthly * 12, 6);
    expect(report.totals.optimisedMonthly).toBeLessThan(report.totals.baselineMonthly);
  });

  it("reports lever totals that sum to the saving", () => {
    const report = computeReport(workload);
    const leverSum = LEVER_ORDER.reduce(
      (total, lever) => total + report.totals.leverTotals[lever],
      0,
    );
    expect(leverSum).toBeCloseTo(report.totals.savingMonthly, 6);
  });

  it("classifies the verdict honestly at the boundaries", () => {
    const tiny = computeReport({ lines: [line({ requestsPerMonth: 50 })] });
    expect(["none", "small"]).toContain(tiny.totals.verdict);

    const big = computeReport({
      lines: [line({ requestsPerMonth: 2_000_000, cacheablePrefixPct: 0 })],
    });
    expect(big.totals.verdict).toBe("big");
  });
});
