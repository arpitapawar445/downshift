import { DEFAULT_MODEL_BY_PROVIDER, MODELS } from "@/lib/engine/models";
import type {
  ProviderId,
  QualityRequirement,
  TaskType,
} from "@/lib/engine/types";
import type { IntakeLine } from "./client";

/**
 * Rule-based intake.
 *
 * The plain-English box is supposed to be a convenience, not a dependency. When
 * no model key is configured — or the model returns something the schema
 * rejects — this parser still turns a paragraph into editable lines, so the
 * feature degrades instead of disappearing. Every field it fills without
 * evidence is listed in `inferred`, and the UI highlights it exactly like the
 * LLM path. It never invents a price: the engine does all arithmetic.
 */

interface TaskSignal {
  task: TaskType;
  pattern: RegExp;
}

const SIGNALS: TaskSignal[] = [
  { task: "classification", pattern: /\b(classif\w*|tag\w*|label\w*|categor\w*|triage|rout(e|ing) (tickets|emails))\b/i },
  { task: "summarization", pattern: /\b(summar\w*|digest\w*|tl;?dr|recaps?|meeting notes)\b/i },
  { task: "rag", pattern: /\b(rag|retriev\w*|knowledge base|documentation|docs? q&a|search (our|the) docs|grounded)\b/i },
  { task: "code", pattern: /\b(code|coding|pull request|refactor\w*|unit tests?|typescript|python|sql|review\w* (code|pr))\b/i },
  { task: "agentic", pattern: /\b(agent\w*|tool[- ]?use|multi[- ]?step|workflow|automat\w*|orchestrat\w*)\b/i },
  { task: "chat", pattern: /\b(chat\w*|support bot|assistant|chatbot|copilot|tickets?|emails?|replies|answers?\b(?! (from|using)))/i },
];

const TASK_LABEL: Record<TaskType, string> = {
  chat: "Chat assistant",
  summarization: "Summaries",
  classification: "Classification",
  rag: "Docs Q&A",
  code: "Code assistant",
  agentic: "Agent workflow",
};

/** Sensible starting shapes per task, used only when the text gives no number. */
const TASK_DEFAULTS: Record<TaskType, { requests: number; input: number; output: number; cache: number }> = {
  chat: { requests: 20_000, input: 1_500, output: 300, cache: 40 },
  summarization: { requests: 4_000, input: 8_000, output: 600, cache: 20 },
  classification: { requests: 50_000, input: 900, output: 60, cache: 50 },
  rag: { requests: 10_000, input: 6_000, output: 400, cache: 60 },
  code: { requests: 6_000, input: 2_500, output: 700, cache: 30 },
  agentic: { requests: 2_000, input: 4_000, output: 500, cache: 20 },
};

const PROVIDER_SIGNALS: Array<{ provider: ProviderId; pattern: RegExp }> = [
  { provider: "anthropic", pattern: /\b(claude|anthropic)\b/i },
  { provider: "google", pattern: /\b(gemini|google|vertex)\b/i },
  { provider: "mistral", pattern: /\b(mistral|ministral)\b/i },
  { provider: "deepseek", pattern: /\bdeepseek\b/i },
  { provider: "groq", pattern: /\b(groq|llama|gpt[- ]?oss)\b/i },
  { provider: "together", pattern: /\b(together|qwen|glm|muse)\b/i },
  { provider: "openai", pattern: /\b(openai|gpt|chatgpt)\b/i },
];

const COUNT_NOUNS =
  "chats|calls|requests|requ\\w*|tickets|queries|messages|summaries|documents|docs|pages|images|jobs|runs|generations|completions|prompts|emails|conversations|sessions";
const COUNT_PATTERN = new RegExp(
  `(?<![$\\d.])(\\d[\\d.,]*)\\s*(k|m|thousand|million)?\\s*(?:[a-z][a-z-]*\\s+){0,3}?(?:${COUNT_NOUNS})\\b`,
  "gi",
);
// Same source, no `g` flag: `test` on a global regex keeps state between calls.
const COUNT_TEST = new RegExp(COUNT_PATTERN.source, "i");
const NUM = "(\\d[\\d.,]*)\\s*(k|m|thousand|million)?\\s*";
const OUTPUT_TOKENS = new RegExp(
  `${NUM}(?:output|answer|response|reply|completion)\\s*tokens?\\b`,
  "i",
);
const INPUT_TOKENS = new RegExp(
  `${NUM}(?:input|prompt|context)\\s*tokens?\\b`,
  "i",
);
const BARE_TOKENS = new RegExp(`${NUM}tokens?\\b`, "i");

function scale(raw: string | undefined, suffix?: string | undefined): number {
  const n = Number((raw ?? "").replace(/,/g, ""));
  if (!Number.isFinite(n)) return 0;
  const unit = (suffix ?? "").toLowerCase();
  if (unit === "k" || unit === "thousand") return Math.round(n * 1_000);
  if (unit === "m" || unit === "million") return Math.round(n * 1_000_000);
  return Math.round(n);
}

function firstMatch(text: string, pattern: RegExp): RegExpMatchArray | null {
  const re = new RegExp(pattern.source, pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`);
  return re.exec(text);
}

/** Split a paragraph into clauses that each describe one kind of work. */
function segments(description: string): string[] {
  // A full stop only ends a sentence when followed by a capital or the end:
  // "GPT-6.2 Sol" and "Gemini 3.8 Flash" are model names, not two sentences.
  const rough = description
    .split(/[;\n]+|\.(?=\s+[A-Z]|\s*$)/)
    .flatMap((part) => part.split(/\s+(?:and|plus|also|then)\s+(?=(?:a|an|the|we|our|one|another|some)\b)/i))
    .map((part) => part.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  const withTask = rough.filter((part) => SIGNALS.some((signal) => signal.pattern.test(part)));
  return withTask.length > 0 ? withTask : [description.replace(/\s+/g, " ").trim()];
}

function detectTask(text: string): { task: TaskType; explicit: boolean } {
  for (const signal of SIGNALS) {
    if (signal.pattern.test(text)) return { task: signal.task, explicit: true };
  }
  return { task: "chat", explicit: false };
}

function detectProvider(text: string): { provider: ProviderId; explicit: boolean } {
  const named = MODELS.find((model) => text.toLowerCase().includes(model.name.toLowerCase()));
  if (named) return { provider: named.provider, explicit: true };
  for (const signal of PROVIDER_SIGNALS) {
    if (signal.pattern.test(text)) return { provider: signal.provider, explicit: true };
  }
  return { provider: "openai", explicit: false };
}

function detectModelId(text: string, provider: ProviderId): { modelId: string; explicit: boolean } {
  const named = MODELS.find(
    (model) => model.provider === provider && text.toLowerCase().includes(model.name.toLowerCase()),
  );
  if (named) return { modelId: named.id, explicit: true };
  return { modelId: DEFAULT_MODEL_BY_PROVIDER[provider], explicit: false };
}

function detectQuality(text: string, task: TaskType): { quality: QualityRequirement; explicit: boolean } {
  if (/\b(frontier|best model|highest quality|no compromise|state of the art|must stay)\b/i.test(text)) {
    return { quality: "frontier", explicit: true };
  }
  if (/\b(cheapest|cheap|whatever|don'?t care|lowest cost|as cheap|cost is all)\b/i.test(text)) {
    return { quality: "cheapest", explicit: true };
  }
  // Code and tool use hide their failures, so the untold default is stricter.
  if (task === "code" || task === "agentic") return { quality: "frontier", explicit: false };
  return { quality: "good_enough", explicit: false };
}

function labelFor(task: TaskType, text: string): string {
  if (task === "chat") {
    if (/\btickets?\b/i.test(text)) return "Ticket replies";
    if (/\bemails?\b/i.test(text)) return "Email replies";
    return TASK_LABEL.chat;
  }
  if (task === "summarization") {
    if (/\bmeeting|\bcall\b/i.test(text)) return "Meeting summaries";
    if (/\bdocument|\bpdf|\breport/i.test(text)) return "Document summaries";
    return TASK_LABEL.summarization;
  }
  if (task === "classification") {
    if (/\btickets?\b/i.test(text)) return "Ticket tagging";
    if (/\bemails?\b/i.test(text)) return "Email triage";
    return TASK_LABEL.classification;
  }
  if (task === "rag" && /\bdocs?|documentation|knowledge/i.test(text)) return "Docs Q&A";
  return TASK_LABEL[task];
}

function buildLine(text: string, index: number): IntakeLine {
  const inferred = new Set<string>();
  const { task, explicit: taskExplicit } = detectTask(text);
  if (!taskExplicit) inferred.add("task");

  const defaults = TASK_DEFAULTS[task];

  const countMatch = firstMatch(text, COUNT_PATTERN);
  const requestsPerMonth = countMatch ? scale(countMatch[1], countMatch[2]) : defaults.requests;
  if (!countMatch) inferred.add("requestsPerMonth");

  const outMatch = firstMatch(text, OUTPUT_TOKENS);
  const inMatch = firstMatch(text, INPUT_TOKENS) ?? firstMatch(text, BARE_TOKENS);
  const inputTokens = inMatch ? scale(inMatch[1], inMatch[2]) : defaults.input;
  const outputTokens = outMatch ? scale(outMatch[1], outMatch[2]) : defaults.output;
  // "2k token prompt" or "400 output tokens": whichever side the number named
  // is taken from the text, and the other side is marked as inferred.
  if (!inMatch) inferred.add("inputTokens");
  if (!outMatch) inferred.add("outputTokens");

  const { provider, explicit: providerExplicit } = detectProvider(text);
  const { modelId, explicit: modelExplicit } = detectModelId(text, provider);
  if (!providerExplicit) inferred.add("provider");
  if (!modelExplicit) inferred.add("modelId");

  const { quality, explicit: qualityExplicit } = detectQuality(text, task);
  if (!qualityExplicit) inferred.add("quality");

  const cacheExplicit = /\b(system prompt|shared context|same (prompt|instructions)|long prompt|knowledge base|fixed preamble)\b/i.test(text);
  const cacheablePrefixPct = cacheExplicit ? 60 : defaults.cache;
  if (!cacheExplicit) inferred.add("cacheablePrefixPct");

  const batchExplicit = /\b(nightly|overnight|batch|offline|background|async\w*|daily job|not real-?time)\b/i.test(text);
  const batchablePct = batchExplicit ? 80 : 0;
  if (!batchExplicit) inferred.add("batchablePct");

  inferred.add("label");

  const line: IntakeLine = {
    id: `line-${index + 1}`,
    label: labelFor(task, text),
    provider,
    modelId,
    requestsPerMonth: Math.max(1, Math.min(1_000_000_000, requestsPerMonth)),
    inputTokens: Math.max(1, Math.min(200_000, inputTokens)),
    outputTokens: Math.max(0, Math.min(200_000, outputTokens)),
    task,
    quality,
    cacheablePrefixPct,
    batchablePct,
    inferred: [...inferred],
  };
  return line;
}

export type RuleOutcome =
  | { ok: true; lines: IntakeLine[]; summary: string }
  | { ok: false; message: string };

/** Never throws. Returns the same shape the model path validates against. */
export function parseWithRules(description: string): RuleOutcome {
  const text = description.replace(/\s+/g, " ").trim();
  if (text.length < 15) {
    return { ok: false, message: "Add a little more detail — a model, a volume, or what the work is." };
  }

  const chunks = segments(text).slice(0, 8);
  const hasSignal = SIGNALS.some((signal) => signal.pattern.test(text));
  if (!hasSignal && !COUNT_TEST.test(text)) {
    return {
      ok: false,
      message:
        "We could not find a workload in that description. Try including a model, a volume, and what the work is.",
    };
  }

  const lines = chunks.map((chunk, index) => buildLine(chunk, index));
  if (lines.length === 0) {
    return { ok: false, message: "We could not find a workload in that description." };
  }

  return {
    ok: true,
    lines,
    summary: `Read with rules, not a model: ${lines.length} ${lines.length === 1 ? "line" : "lines"} built from your wording.`,
  };
}
