import { MODELS, requireModel } from "./models";
import {
  LEVER_ORDER,
  REQUIRED_TIER,
  TASK_LABELS,
  type Lever,
  type LeverStep,
  type LineResult,
  type Model,
  type OptionComparison,
  type QualityTier,
  type Report,
  type ReportTotals,
  type TaskType,
  type Workload,
  type WorkloadLine,
} from "./types";

/** A 5-minute cache TTL means at most 12 prefix writes per hour. */
const CACHE_WRITES_PER_HOUR = 12;
const HOURS_PER_MONTH = 730;
const METERLINE_DISCOUNT = 0.2;

/**
 * Share of traffic we assume is "easy" enough to send one tier below the
 * user's quality bar. Derived from how much difficulty variance each task has:
 * tagging a ticket is usually trivial, an agentic run rarely is.
 * Justified at length in MODEL_TIERS.md.
 */
export const ROUTING_SPLIT: Record<TaskType, number> = {
  classification: 0.7,
  summarization: 0.45,
  rag: 0.35,
  chat: 0.3,
  code: 0.2,
  agentic: 0.1,
};

export interface CostParts {
  inputCost: number;
  outputCost: number;
  total: number;
}

export interface CostOptions {
  cache: boolean;
  batch: boolean;
  prefixShare: number;
  batchShare: number;
  requestsPerHour: number;
}

/** Exported for tests. Not part of the public report API. */
export function costForModel(
  model: Model,
  requests: number,
  inputTokens: number,
  outputTokens: number,
  opts: CostOptions,
): CostParts {
  const { cacheReadPerM, cacheWritePerM, batchDiscount } = model.prices;

  const cacheable = opts.cache && cacheReadPerM !== null;
  const cachedTokens = cacheable ? inputTokens * opts.prefixShare : 0;
  const freshTokens = inputTokens - cachedTokens;

  let inputPerRequest = (freshTokens * model.prices.inputPerM) / 1e6;

  if (cacheable && cachedTokens > 0) {
    inputPerRequest += (cachedTokens * cacheReadPerM) / 1e6;

    // Anthropic charges a write premium; everyone else's caching is automatic.
    if (cacheWritePerM !== null) {
      const writePremiumPerM = Math.max(0, cacheWritePerM - model.prices.inputPerM);
      const writesPerRequest = Math.min(
        1,
        CACHE_WRITES_PER_HOUR / Math.max(opts.requestsPerHour, 1e-9),
      );
      inputPerRequest += (writesPerRequest * cachedTokens * writePremiumPerM) / 1e6;
    }
  }

  let outputPerRequest = (outputTokens * model.prices.outputPerM) / 1e6;

  if (opts.batch && opts.batchShare > 0 && batchDiscount > 0) {
    const factor = 1 - opts.batchShare * batchDiscount;
    inputPerRequest *= factor;
    outputPerRequest *= factor;
  }

  const inputCost = inputPerRequest * requests;
  const outputCost = outputPerRequest * requests;
  return { inputCost, outputCost, total: inputCost + outputCost };
}

/** Exported for tests: the plain list-price bill, no levers. */
export function standardCost(model: Model, line: WorkloadLine): number {
  return (
    (line.requestsPerMonth *
      (line.inputTokens * model.prices.inputPerM +
        line.outputTokens * model.prices.outputPerM)) /
    1e6
  );
}

function tierFor(model: Model, task: TaskType): QualityTier {
  return model.quality[task];
}

function cheapestMeeting(
  task: TaskType,
  minTier: QualityTier,
  line: WorkloadLine,
): Model {
  const candidates = MODELS.filter((m) => tierFor(m, task) >= minTier);
  let best = candidates[0]!;
  let bestCost = standardCost(best, line);
  for (const model of candidates.slice(1)) {
    const cost = standardCost(model, line);
    if (cost < bestCost - 1e-9) {
      best = model;
      bestCost = cost;
    }
  }
  return best;
}

function cheapestBelow(
  task: TaskType,
  maxTier: QualityTier,
  line: WorkloadLine,
  cheaperThan: Model,
): Model | null {
  const ceiling = standardCost(cheaperThan, line);
  let best: Model | null = null;
  let bestCost = ceiling;
  for (const model of MODELS) {
    if (tierFor(model, task) > maxTier) continue;
    const cost = standardCost(model, line);
    if (cost < bestCost - 1e-9) {
      best = model;
      bestCost = cost;
    }
  }
  return best;
}

function fmtUsd(value: number): string {
  if (value >= 100) return `$${Math.round(value).toLocaleString("en-US")}`;
  if (value >= 1) return `$${value.toFixed(2)}`;
  if (value >= 0.01) return `$${value.toFixed(3)}`;
  return `$${value.toFixed(4)}`;
}

export function computeLine(line: WorkloadLine): LineResult {
  const currentModel = requireModel(line.modelId);
  const baseline = standardCost(currentModel, line);
  const requestsPerHour = line.requestsPerMonth / HOURS_PER_MONTH;
  const prefixShare = Math.min(1, Math.max(0, line.cacheablePrefixPct / 100));
  const batchShare = Math.min(1, Math.max(0, line.batchablePct / 100));
  const minTier = REQUIRED_TIER[line.quality];

  const baseOpts: CostOptions = {
    cache: false,
    batch: false,
    prefixShare,
    batchShare,
    requestsPerHour,
  };

  // ── 1. Downgrade ──────────────────────────────────────────────────────
  const target = cheapestMeeting(line.task, minTier, line);
  const targetCost = standardCost(target, line);
  const downgraded = target.id !== currentModel.id && targetCost < baseline - 1e-9;
  const primary = downgraded ? target : currentModel;
  let running = downgraded ? targetCost : baseline;
  const steps: LeverStep[] = [];

  const priceLine = (m: Model) =>
    `$${m.prices.inputPerM.toFixed(2)} in / $${m.prices.outputPerM.toFixed(2)} out per 1M`;

  steps.push({
    lever: "downgrade",
    costAfter: running,
    saving: baseline - running,
    applied: downgraded,
    detail: downgraded
      ? `${target.name} sits in the ${tierFor(target, line.task)}/4 tier for ${TASK_LABELS[
          line.task
        ].toLowerCase()} — enough for your "${line.quality.replace("_", " ")}" bar — at ${priceLine(
          target,
        )} instead of ${priceLine(currentModel)}.`
      : `Nothing cheaper clears your "${line.quality.replace("_", " ")}" bar for ${TASK_LABELS[
          line.task
        ].toLowerCase()}, so the model stays and the savings come from the levers below.`,
  });

  // ── 2. Routing ────────────────────────────────────────────────────────
  const routeShare = ROUTING_SPLIT[line.task];
  const routeTarget = cheapestBelow(
    line.task,
    Math.max(1, minTier - 1) as QualityTier,
    line,
    primary,
  );
  let routed = false;
  let mixturePrimary = 1;
  let mixtureSecondary = 0;

  if (routeTarget && routeShare > 0) {
    const before = running;
    const a = costForModel(primary, line.requestsPerMonth, line.inputTokens, line.outputTokens, {
      ...baseOpts,
      cache: false,
      batch: false,
    }).total;
    const b = costForModel(
      routeTarget,
      line.requestsPerMonth,
      line.inputTokens,
      line.outputTokens,
      { ...baseOpts, cache: false, batch: false },
    ).total;
    const after = a * (1 - routeShare) + b * routeShare;
    if (after < before - 1e-9) {
      running = after;
      routed = true;
      mixturePrimary = 1 - routeShare;
      mixtureSecondary = routeShare;
      steps.push({
        lever: "routing",
        costAfter: running,
        saving: before - after,
        applied: true,
        detail: `Send the easiest ${Math.round(routeShare * 100)}% of ${TASK_LABELS[
          line.task
        ].toLowerCase()} requests to ${routeTarget.name} (one tier lower) and keep the rest on ${
          primary.name
        }.`,
      });
    }
  }
  if (!routed) {
    steps.push({
      lever: "routing",
      costAfter: running,
      saving: 0,
      applied: false,
      detail: `There is no cheaper model below ${primary.name} worth routing to for this task, so routing adds nothing.`,
    });
  }

  // ── 3. Caching (on the post-downgrade, post-routing mix) ──────────────
  const cacheSupported = primary.prices.cacheReadPerM !== null;
  let before = running;
  if (prefixShare > 0 && cacheSupported) {
    const primaryCost = costForModel(
      primary,
      line.requestsPerMonth * mixturePrimary,
      line.inputTokens,
      line.outputTokens,
      { ...baseOpts, cache: true },
    ).total;
    const secondaryCost =
      mixtureSecondary > 0
        ? costForModel(
            routeTarget!,
            line.requestsPerMonth * mixtureSecondary,
            line.inputTokens,
            line.outputTokens,
            { ...baseOpts, cache: true },
          ).total
        : 0;
    running = primaryCost + secondaryCost;
  }
  const cacheApplied = running < before - 1e-9;
  steps.push({
    lever: "caching",
    costAfter: running,
    saving: before - running,
    applied: cacheApplied,
    detail: !cacheSupported
      ? `${primary.name} has no published cache-read rate, so we claim no caching savings.`
      : prefixShare === 0
        ? "You reported no repeated prefix, so there is nothing to cache."
        : cacheApplied
          ? `Cache the ${Math.round(prefixShare * 100)}% repeated prefix at $${primary.prices.cacheReadPerM!.toFixed(
              3,
            )}/1M instead of $${primary.prices.inputPerM.toFixed(2)}/1M. A 5-minute TTL rewrites the prefix at most 12×/hour, which is why low-traffic lines gain less.`
          : "Caching would cost more than it saves at this traffic volume.",
  });

  // ── 4. Batch / off-peak ───────────────────────────────────────────────
  before = running;
  if (batchShare > 0) {
    const primaryCost = costForModel(
      primary,
      line.requestsPerMonth * mixturePrimary,
      line.inputTokens,
      line.outputTokens,
      { ...baseOpts, cache: true, batch: true },
    ).total;
    const secondaryCost =
      mixtureSecondary > 0
        ? costForModel(
            routeTarget!,
            line.requestsPerMonth * mixtureSecondary,
            line.inputTokens,
            line.outputTokens,
            { ...baseOpts, cache: true, batch: true },
          ).total
        : 0;
    running = primaryCost + secondaryCost;
  }
  const batchApplied = running < before - 1e-9;
  steps.push({
    lever: "batch",
    costAfter: running,
    saving: before - running,
    applied: batchApplied,
    detail:
      batchShare === 0
        ? "You marked no traffic as able to wait 24 hours, so batch pricing does not apply."
        : batchApplied
          ? `${Math.round(batchShare * 100)}% of requests can wait up to 24h, and batch/off-peak billing is ${Math.round(
              primary.prices.batchDiscount * 100,
            )}% off input and output.`
          : "This model has no batch or off-peak discount.",
  });

  // ── 5. Committed capacity (applied last, on what is left) ─────────────
  before = running;
  running = running * (1 - METERLINE_DISCOUNT);
  steps.push({
    lever: "committed",
    costAfter: running,
    saving: before - running,
    applied: running > 0,
    detail: `Meterline committed capacity takes a flat 20% off the remaining ${fmtUsd(
      before,
    )}/month (an assumption for this exercise, applied last so it compounds with nothing).`,
  });

  const optimised = running;
  const savingMonthly = baseline - optimised;

  // Effective rates actually paid, after caching + batch but before the
  // committed-capacity billing discount. Useful in the UI ("$0.41/1M in").
  const finalOpts: CostOptions = { ...baseOpts, cache: true, batch: true };
  const finalParts = costForModel(
    primary,
    line.requestsPerMonth * mixturePrimary,
    line.inputTokens,
    line.outputTokens,
    finalOpts,
  );
  const finalSecondaryParts =
    mixtureSecondary > 0
      ? costForModel(
          routeTarget!,
          line.requestsPerMonth * mixtureSecondary,
          line.inputTokens,
          line.outputTokens,
          finalOpts,
        )
      : { inputCost: 0, outputCost: 0, total: 0 };
  const finalInputCost = finalParts.inputCost + finalSecondaryParts.inputCost;
  const finalOutputCost = finalParts.outputCost + finalSecondaryParts.outputCost;

  const options = buildOptions(line, primary, baseline);

  const reason = downgraded
    ? `${primary.name} is the cheapest model that still clears your quality bar for ${TASK_LABELS[
        line.task
      ].toLowerCase()}.`
    : `${currentModel.name} is already the cheapest model that clears your bar for ${TASK_LABELS[
        line.task
      ].toLowerCase()}; the remaining savings are process, not model choice.`;

  return {
    line,
    currentModel,
    baselineMonthly: baseline,
    steps,
    optimisedMonthly: optimised,
    savingMonthly,
    savingPct: baseline > 0 ? (savingMonthly / baseline) * 100 : 0,
    recommendedModel: primary,
    recommendationReason: reason,
    downgraded,
    routed,
    cacheApplied,
    batchApplied,
    options,
    effectiveInputPricePerM:
      line.requestsPerMonth > 0 && line.inputTokens > 0
        ? (finalInputCost / (line.requestsPerMonth * line.inputTokens)) * 1e6
        : 0,
    effectiveOutputPricePerM:
      line.requestsPerMonth > 0 && line.outputTokens > 0
        ? (finalOutputCost / (line.requestsPerMonth * line.outputTokens)) * 1e6
        : 0,
  };
}

function buildOptions(
  line: WorkloadLine,
  primary: Model,
  baseline: number,
): OptionComparison[] {
  const minTier = REQUIRED_TIER[line.quality];
  const scored = MODELS.map((model) => ({
    model,
    cost: standardCost(model, line),
    meets: tierFor(model, line.task) >= minTier,
  }));

  const chosen: typeof scored = [];
  const recommendRow = scored.find((s) => s.model.id === primary.id);
  if (recommendRow) chosen.push(recommendRow);

  for (const row of [...scored].sort((a, b) => a.cost - b.cost)) {
    if (chosen.length >= 3) break;
    if (!row.meets) continue;
    if (chosen.some((c) => c.model.id === row.model.id)) continue;
    chosen.push(row);
  }

  if (chosen.length < 3) {
    const cheapestBelowBar = [...scored]
      .filter((s) => !s.meets)
      .sort((a, b) => a.cost - b.cost)[0];
    if (cheapestBelowBar) chosen.push(cheapestBelowBar);
  }

  return chosen.map(({ model, cost, meets }) => {
    const delta = baseline - cost;
    let tradeoff: string;
    if (model.id === line.modelId) {
      tradeoff = "What you run today.";
    } else if (!meets) {
      tradeoff = `Below your "${line.quality.replace("_", " ")}" bar — only viable if you accept the quality drop.`;
    } else if (cost < baseline) {
      tradeoff = `Meets the bar · ${Math.round((delta / Math.max(baseline, 1e-9)) * 100)}% cheaper before caching and batch.`;
    } else {
      tradeoff = "Meets the bar but costs more than what you run today.";
    }
    return {
      modelId: model.id,
      name: model.name,
      providerLabel: model.providerLabel,
      monthlyCost: cost,
      qualityTier: tierFor(model, line.task),
      meetsRequirement: meets,
      deltaMonthly: delta,
      tradeoff,
    };
  });
}

export function computeReport(workload: Workload, now = new Date()): Report {
  const lines = workload.lines.map(computeLine);

  const baselineMonthly = sum(lines.map((l) => l.baselineMonthly));
  const optimisedMonthly = sum(lines.map((l) => l.optimisedMonthly));
  const savingMonthly = baselineMonthly - optimisedMonthly;

  const leverTotals = LEVER_ORDER.reduce(
    (acc, lever) => {
      acc[lever] = sum(
        lines.flatMap((l) => l.steps.filter((s) => s.lever === lever).map((s) => s.saving)),
      );
      return acc;
    },
    {} as Record<Lever, number>,
  );

  const savingPct = baselineMonthly > 0 ? (savingMonthly / baselineMonthly) * 100 : 0;

  const totals: ReportTotals = {
    baselineMonthly,
    optimisedMonthly,
    savingMonthly,
    savingPct,
    savingAnnual: savingMonthly * 12,
    leverTotals,
    verdict:
      savingMonthly >= 1000
        ? "big"
        : savingMonthly >= 50
          ? "moderate"
          : savingMonthly > 0.5
            ? "small"
            : "none",
  };

  const assumptions = [
    `Prices are standard-tier list prices checked ${"2026-12-12"}. Enterprise discounts, long-context tiers and regional uplifts are not modelled.`,
    "Meterline's committed-capacity discount is a flat 20% off the optimised bill, applied last. It is an assumption for this exercise, not a published price.",
    "Prompt caching assumes a 5-minute TTL and at most 12 prefix writes per hour, so low-traffic lines gain less from caching than high-traffic ones.",
    "Batch / off-peak pricing is applied only to the share of requests you said could wait up to 24 hours.",
    `Routing sends the easiest share of traffic one tier below your bar: classification ${Math.round(
      ROUTING_SPLIT.classification * 100,
    )}%, summarisation ${Math.round(ROUTING_SPLIT.summarization * 100)}%, RAG ${Math.round(
      ROUTING_SPLIT.rag * 100,
    )}%, chat ${Math.round(ROUTING_SPLIT.chat * 100)}%, code ${Math.round(
      ROUTING_SPLIT.code * 100,
    )}%, agentic ${Math.round(ROUTING_SPLIT.agentic * 100)}%.`,
    "Levers are applied in one fixed order — downgrade → routing → caching → batch → committed — and each is measured on the bill the previous lever left behind. That is why the savings add up to the total exactly, with nothing counted twice.",
    "Quality tiers are a coarse 4-point scale per task type. A tier-3 model can be 50× cheaper than a tier-4 one, so a large number is only real if the quality bar you chose is accurate. Spot-check 100 requests before switching.",
  ];

  return {
    version: 1,
    createdAt: now.toISOString(),
    lines,
    totals,
    assumptions,
    hasQualityRisk: lines.some(
      (l) => l.routed || l.recommendedModel.quality[l.line.task] < REQUIRED_TIER[l.line.quality],
    ),
  };
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}
