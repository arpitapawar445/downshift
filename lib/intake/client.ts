import { validateIntake } from "@/lib/engine/schema";
import type { WorkloadLine } from "@/lib/engine/types";
import { INTAKE_JSON_SCHEMA, buildIntakeMessages } from "./prompt";

export type IntakeFailureReason =
  | "not_configured"
  | "timeout"
  | "http_error"
  | "invalid_json"
  | "schema"
  | "insufficient_detail";

export interface IntakeMeta {
  model: string;
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
}

export type IntakeLine = WorkloadLine & { inferred: string[]; resolvedNote?: string };

export type IntakeOutcome =
  | { ok: true; lines: IntakeLine[]; summary?: string; meta: IntakeMeta }
  | {
      ok: false;
      reason: IntakeFailureReason;
      message: string;
      details?: string[];
      meta?: IntakeMeta;
    };

const TIMEOUT_MS = 12_000;

export function llmConfigured(): boolean {
  return Boolean(process.env.LLM_API_KEY);
}

/** Per-1M prices used only to meter our own spend against the daily cap. */
function meterRates(): { input: number; output: number } {
  return {
    input: Number(process.env.LLM_INPUT_PRICE_PER_M ?? 0.1),
    output: Number(process.env.LLM_OUTPUT_PRICE_PER_M ?? 0.5),
  };
}

export function estimateCostUsd(inputTokens: number, outputTokens: number): number {
  const rates = meterRates();
  return (inputTokens * rates.input + outputTokens * rates.output) / 1e6;
}

interface ChatChoice {
  message?: { content?: string | null };
}
interface ChatResponse {
  choices?: ChatChoice[];
  usage?: { prompt_tokens?: number; completion_tokens?: number };
  error?: { message?: string };
}

async function callProvider(
  description: string,
  mode: "json_schema" | "json_object",
): Promise<Response> {
  const base = (process.env.LLM_BASE_URL ?? "https://api.openai.com/v1").replace(/\/+$/, "");
  const body: Record<string, unknown> = {
    model: process.env.LLM_MODEL ?? "gpt-6-luna",
    messages: buildIntakeMessages(description),
    temperature: 0.2,
    max_tokens: 1400,
  };

  if (mode === "json_schema") {
    body.response_format = {
      type: "json_schema",
      json_schema: { name: "workload_intake", strict: true, schema: INTAKE_JSON_SCHEMA },
    };
  } else {
    body.response_format = { type: "json_object" };
  }

  return fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${process.env.LLM_API_KEY ?? ""}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
}

function stripFences(text: string): string {
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return (fence?.[1] ?? text).trim();
}

/**
 * Turn a plain-English description into validated workload lines.
 *
 * Failure is a first-class outcome: every branch returns a machine-readable
 * reason and a message the UI can show next to the still-working manual form.
 */
export async function extractWorkload(description: string): Promise<IntakeOutcome> {
  if (!llmConfigured()) {
    return {
      ok: false,
      reason: "not_configured",
      message:
        "The plain-English intake is not configured on this deployment. The manual form works exactly the same.",
    };
  }

  const started = Date.now();
  let response: Response | null = null;
  let lastError = "";

  for (const mode of ["json_schema", "json_object"] as const) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const candidate = await callProvider(description, mode);
        if (candidate.ok) {
          response = candidate;
          break;
        }
        lastError = `HTTP ${candidate.status}`;
        // A 4xx that is not a rate limit usually means this provider does not
        // support the mode we asked for — try the next mode, don't blindly retry.
        if (candidate.status !== 429 && candidate.status < 500) break;
      } catch (error) {
        const name = error instanceof Error ? error.name : "Error";
        if (name === "TimeoutError" || name === "AbortError") {
          return {
            ok: false,
            reason: "timeout",
            message:
              "The intake model took longer than 12 seconds. Fill the numbers in below — it is faster anyway.",
          };
        }
        lastError = error instanceof Error ? error.message : String(error);
      }
    }
    if (response) break;
  }

  if (!response) {
    return {
      ok: false,
      reason: "http_error",
      message: `The intake model is unavailable right now (${lastError || "unknown error"}). The manual form below still works.`,
    };
  }

  let payload: ChatResponse;
  try {
    payload = (await response.json()) as ChatResponse;
  } catch {
    return {
      ok: false,
      reason: "invalid_json",
      message: "The intake model returned a malformed response. Use the manual form below.",
    };
  }

  const content = payload.choices?.[0]?.message?.content;
  const inputTokens = payload.usage?.prompt_tokens ?? 0;
  const outputTokens = payload.usage?.completion_tokens ?? 0;
  const costUsd = estimateCostUsd(inputTokens, outputTokens);
  const meta: IntakeMeta = {
    model: process.env.LLM_MODEL ?? "gpt-6-luna",
    latencyMs: Date.now() - started,
    inputTokens,
    outputTokens,
    costUsd,
  };

  if (!content) {
    return {
      ok: false,
      reason: "invalid_json",
      message: "The intake model returned no content. Use the manual form below.",
      meta,
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(stripFences(content));
  } catch {
    return {
      ok: false,
      reason: "invalid_json",
      message:
        "We could not read the intake model's output as JSON, so we did not guess. Your manual form is untouched.",
      meta,
    };
  }

  const validated = validateIntake(parsed);

  if (!validated.ok) {
    return {
      ok: false,
      reason: "schema",
      message:
        "The extracted data did not pass our schema check, so we threw it away rather than show you wrong numbers.",
      details: validated.errors.slice(0, 4).map((e) => `${e.path}: ${e.message}`),
      meta,
    };
  }

  if (validated.lines.length === 0) {
    return {
      ok: false,
      reason: "insufficient_detail",
      message:
        "We could not find a workload in that description. Try including a model, a volume, and what the work is.",
      meta,
    };
  }

  return { ok: true, lines: validated.lines, summary: validated.summary, meta };
}
