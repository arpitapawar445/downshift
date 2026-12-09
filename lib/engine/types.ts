/**
 * Shared vocabulary for the cost engine.
 *
 * Everything the engine needs is declared here so that the UI, the intake
 * validator and the tests all speak the same language.
 */

export const TASK_TYPES = [
  "chat",
  "classification",
  "summarization",
  "code",
  "rag",
  "agentic",
] as const;
export type TaskType = (typeof TASK_TYPES)[number];

export const TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat assistant",
  classification: "Classification / extraction",
  summarization: "Summarisation",
  code: "Code generation",
  rag: "RAG / Q&A",
  agentic: "Agentic / multi-step",
};

/**
 * Quality tiers are a 4-point scale per task type. They are assigned in
 * tiers.ts and justified in MODEL_TIERS.md. The numbers are deliberately
 * coarse: the point is a defensible ordering, not a fake benchmark score.
 */
export type QualityTier = 1 | 2 | 3 | 4;

export const QUALITY_REQUIREMENTS = [
  "frontier",
  "good_enough",
  "cheapest",
] as const;
export type QualityRequirement = (typeof QUALITY_REQUIREMENTS)[number];

export const QUALITY_LABELS: Record<QualityRequirement, string> = {
  frontier: "Must stay frontier",
  good_enough: "Good enough is fine",
  cheapest: "Cheapest that works",
};

/** Minimum tier a model must reach to satisfy a requirement. */
export const REQUIRED_TIER: Record<QualityRequirement, QualityTier> = {
  frontier: 4,
  good_enough: 3,
  cheapest: 2,
};

export const TIER_LABELS: Record<QualityTier, string> = {
  4: "Frontier",
  3: "Strong",
  2: "Mid",
  1: "Budget",
};

export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "together"
  | "groq";

export type ModelTier = "flagship" | "mid" | "small";

export interface ModelPrices {
  /** USD per 1M input tokens, standard tier. */
  inputPerM: number;
  /** USD per 1M output tokens, standard tier. */
  outputPerM: number;
  /**
   * USD per 1M cached *read* tokens. `null` means the provider publishes no
   * cache rate for this model, so the caching lever does not apply.
   */
  cacheReadPerM: number | null;
  /**
   * USD per 1M cache *write* tokens. `null` means no write premium (automatic
   * or implicit caching), so writes are free.
   */
  cacheWritePerM: number | null;
  /** Fraction taken off input+output by the provider's batch/off-peak tier. */
  batchDiscount: number;
  /** Human note about a quirk, surfaced in the UI. */
  note?: string;
}

export interface Model {
  id: string;
  provider: ProviderId;
  providerLabel: string;
  name: string;
  tier: ModelTier;
  prices: ModelPrices;
  /** Quality tier per task type. */
  quality: Record<TaskType, QualityTier>;
  contextK: number;
  pricingUrl: string;
}

export interface WorkloadLine {
  id: string;
  label: string;
  provider: ProviderId;
  modelId: string;
  requestsPerMonth: number;
  inputTokens: number;
  outputTokens: number;
  task: TaskType;
  quality: QualityRequirement;
  /** 0–100: share of input tokens that is a stable repeated prefix. */
  cacheablePrefixPct: number;
  /** 0–100: share of requests that can wait up to 24h. */
  batchablePct: number;
}

export interface Workload {
  lines: WorkloadLine[];
}

export type Lever = "downgrade" | "routing" | "caching" | "batch" | "committed";

export const LEVER_ORDER: Lever[] = [
  "downgrade",
  "routing",
  "caching",
  "batch",
  "committed",
];

export const LEVER_LABELS: Record<Lever, string> = {
  downgrade: "Model downgrade",
  routing: "Route easy requests",
  caching: "Prompt caching",
  batch: "Batch / off-peak",
  committed: "Meterline capacity",
};

export interface LeverStep {
  lever: Lever;
  /** Monthly spend for this line after this lever has been applied. */
  costAfter: number;
  /** Incremental saving versus the previous step. Never negative. */
  saving: number;
  /** One sentence, user-facing, explaining the number. */
  detail: string;
  applied: boolean;
}

export interface OptionComparison {
  modelId: string;
  name: string;
  providerLabel: string;
  monthlyCost: number;
  qualityTier: QualityTier;
  meetsRequirement: boolean;
  /** Saving versus today's spend on this line (negative = more expensive). */
  deltaMonthly: number;
  tradeoff: string;
}

export interface LineResult {
  line: WorkloadLine;
  currentModel: Model;
  baselineMonthly: number;
  steps: LeverStep[];
  optimisedMonthly: number;
  savingMonthly: number;
  savingPct: number;
  recommendedModel: Model;
  recommendationReason: string;
  downgraded: boolean;
  routed: boolean;
  cacheApplied: boolean;
  batchApplied: boolean;
  options: OptionComparison[];
  effectiveInputPricePerM: number;
  effectiveOutputPricePerM: number;
}

export type Verdict = "big" | "moderate" | "small" | "none";

export interface ReportTotals {
  baselineMonthly: number;
  optimisedMonthly: number;
  savingMonthly: number;
  savingPct: number;
  savingAnnual: number;
  leverTotals: Record<Lever, number>;
  verdict: Verdict;
}

export interface Report {
  version: 1;
  createdAt: string;
  lines: LineResult[];
  totals: ReportTotals;
  /** Every assumption the number depends on, in plain English. */
  assumptions: string[];
  /** True when at least one line's recommendation is a quality compromise. */
  hasQualityRisk: boolean;
}
