import { z } from "zod";
import { MODELS, getModel } from "./models";
import {
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  type ProviderId,
  type Workload,
  type WorkloadLine,
} from "./types";

export const taskTypeSchema = z.enum(TASK_TYPES);
export const qualitySchema = z.enum(QUALITY_REQUIREMENTS);

export const providerSchema = z.enum([
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "together",
  "groq",
]);

const int = (min: number, max: number, field: string) =>
  z
    .number({ invalid_type_error: `${field} must be a number` })
    .int(`${field} must be a whole number`)
    .min(min, `${field} must be at least ${min}`)
    .max(max, `${field} must be at most ${max}`);

/** One line of the manual form / one line after intake extraction. */
export const workloadLineSchema = z
  .object({
    id: z.string().min(1).max(64).optional(),
    label: z.string().trim().min(1, "Give the line a name").max(80),
    provider: providerSchema,
    modelId: z.string().min(1, "Pick a model"),
    requestsPerMonth: int(1, 1_000_000_000, "Requests per month"),
    inputTokens: int(1, 200_000, "Input tokens"),
    outputTokens: int(0, 200_000, "Output tokens"),
    task: taskTypeSchema,
    quality: qualitySchema,
    cacheablePrefixPct: z
      .number()
      .min(0, "Repeated prefix cannot be negative")
      .max(100, "Repeated prefix cannot exceed 100%"),
    batchablePct: z
      .number()
      .min(0, "Batchable share cannot be negative")
      .max(100, "Batchable share cannot exceed 100%"),
  })
  .superRefine((line, ctx) => {
    const model = getModel(line.modelId);
    if (!model) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["modelId"],
        message: `Unknown model "${line.modelId}"`,
      });
      return;
    }
    if (model.provider !== line.provider) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["provider"],
        message: `${model.name} belongs to ${model.providerLabel}, not ${line.provider}`,
      });
    }
  });

export const workloadSchema = z.object({
  lines: z
    .array(workloadLineSchema)
    .min(1, "Add at least one workload line")
    .max(12, "Twelve lines is the limit — group similar work together"),
});

export type WorkloadLineInput = z.infer<typeof workloadLineSchema>;

export interface ParseSuccess<T> {
  ok: true;
  data: T;
}
export interface ParseFailure {
  ok: false;
  errors: Array<{ path: string; message: string }>;
}

export function parseWorkload(
  input: unknown,
): ParseSuccess<Workload> | ParseFailure {
  const parsed = workloadSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map((issue) => ({
        path: issue.path.join(".") || "(root)",
        message: issue.message,
      })),
    };
  }

  const lines: WorkloadLine[] = parsed.data.lines.map((line, index) => ({
    id: line.id ?? `line-${index + 1}`,
    label: line.label,
    provider: line.provider,
    modelId: line.modelId,
    requestsPerMonth: Math.round(line.requestsPerMonth),
    inputTokens: Math.round(line.inputTokens),
    outputTokens: Math.round(line.outputTokens),
    task: line.task,
    quality: line.quality,
    cacheablePrefixPct: round1(line.cacheablePrefixPct),
    batchablePct: round1(line.batchablePct),
  }));

  return { ok: true, data: { lines } };
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

// ─────────────────────────── Intake (LLM) schema ───────────────────────────

const INFERRED_FIELDS = [
  "label",
  "provider",
  "modelId",
  "requestsPerMonth",
  "inputTokens",
  "outputTokens",
  "task",
  "quality",
  "cacheablePrefixPct",
  "batchablePct",
] as const;

export const INTAKE_MAX_LINES = 8;

/**
 * The shape we accept back from the intake model. Deliberately strict: if any
 * numeric field is missing or out of range we reject the whole response and
 * fall back to the manual form rather than guessing a price from bad data.
 */
export const intakeLineSchema = z.object({
  label: z.string().trim().min(1).max(60),
  provider: providerSchema,
  modelId: z.string().min(1).max(64),
  requestsPerMonth: int(1, 1_000_000_000, "requestsPerMonth"),
  inputTokens: int(1, 200_000, "inputTokens"),
  outputTokens: int(0, 200_000, "outputTokens"),
  task: taskTypeSchema,
  quality: qualitySchema,
  cacheablePrefixPct: z.number().min(0).max(100),
  batchablePct: z.number().min(0).max(100),
  inferred: z.array(z.enum(INFERRED_FIELDS)).max(INFERRED_FIELDS.length),
});

export const intakeResponseSchema = z.object({
  lines: z.array(intakeLineSchema).min(1).max(INTAKE_MAX_LINES),
  summary: z.string().max(400).optional(),
});

export type IntakeResponse = z.infer<typeof intakeResponseSchema>;
export type IntakeLine = z.infer<typeof intakeLineSchema>;

export type IntakeValidation =
  | {
      ok: true;
      lines: Array<WorkloadLine & { inferred: string[]; resolvedNote?: string }>;
      summary?: string;
    }
  | { ok: false; errors: Array<{ path: string; message: string }> };

/**
 * Validate raw model output, resolve each model id against the catalog, and
 * downgrade gracefully: an unrecognised model becomes the provider's mid-tier
 * default and is flagged as inferred instead of failing the user's whole run.
 */
export function validateIntake(raw: unknown): IntakeValidation {
  const parsed = intakeResponseSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map((issue) => ({
        path: issue.path.join(".") || "(root)",
        message: issue.message,
      })),
    };
  }

  const lines = parsed.data.lines.map((line, index) => {
    const inferred = new Set<string>(line.inferred);
    const resolved = resolveModel(line.provider, line.modelId);
    if (resolved.note) inferred.add("modelId");

    const workloadLine: WorkloadLine = {
      id: `ai-${index + 1}`,
      label: line.label,
      provider: resolved.model.provider,
      modelId: resolved.model.id,
      requestsPerMonth: Math.round(line.requestsPerMonth),
      inputTokens: Math.round(line.inputTokens),
      outputTokens: Math.round(line.outputTokens),
      task: line.task,
      quality: line.quality,
      cacheablePrefixPct: round1(line.cacheablePrefixPct),
      batchablePct: round1(line.batchablePct),
    };

    return {
      ...workloadLine,
      inferred: [...inferred],
      ...(resolved.note ? { resolvedNote: resolved.note } : {}),
    };
  });

  return { ok: true, lines, summary: parsed.data.summary };
}

export function resolveModel(
  provider: ProviderId,
  rawModel: string,
): { model: (typeof MODELS)[number]; note?: string } {
  const direct = getModel(rawModel);
  if (direct) return { model: direct };

  const needle = rawModel.toLowerCase().replace(/[^a-z0-9.]/g, "");
  const byName = MODELS.find(
    (m) =>
      m.provider === provider &&
      m.name.toLowerCase().replace(/[^a-z0-9.]/g, "").includes(needle),
  );
  if (byName) return { model: byName };

  const fallback = MODELS.find((m) => m.provider === provider && m.tier === "mid");
  const fallbackModel = fallback ?? MODELS.find((m) => m.provider === provider)!;
  return {
    model: fallbackModel,
    note: `Mapped "${rawModel}" to ${fallbackModel.name} — please check this is the model you run.`,
  };
}
