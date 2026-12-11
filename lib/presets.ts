import type { WorkloadLine } from "@/lib/engine/types";

export interface Preset {
  id: string;
  label: string;
  blurb: string;
  lines: WorkloadLine[];
}

export const PRESETS: Preset[] = [
  {
    id: "support",
    label: "Support bot + nightly tagging",
    blurb: "40k chats on a frontier model, plus 200k tickets tagged overnight",
    lines: [
      {
        id: "preset-support-chat",
        label: "Support chat assistant",
        provider: "openai",
        modelId: "gpt-6.3-astra",
        requestsPerMonth: 40_000,
        inputTokens: 2_000,
        outputTokens: 350,
        task: "chat",
        quality: "good_enough",
        cacheablePrefixPct: 70,
        batchablePct: 0,
      },
      {
        id: "preset-support-tag",
        label: "Nightly ticket tagging",
        provider: "openai",
        modelId: "gpt-6.3-astra",
        requestsPerMonth: 200_000,
        inputTokens: 600,
        outputTokens: 20,
        task: "classification",
        quality: "cheapest",
        cacheablePrefixPct: 10,
        batchablePct: 100,
      },
    ],
  },
  {
    id: "rag",
    label: "RAG over internal docs",
    blurb: "120k answers a month, 12 retrieved chunks in every prompt",
    lines: [
      {
        id: "preset-rag",
        label: "Docs Q&A",
        provider: "anthropic",
        modelId: "claude-sonnet-5.5",
        requestsPerMonth: 120_000,
        inputTokens: 4_200,
        outputTokens: 400,
        task: "rag",
        quality: "good_enough",
        cacheablePrefixPct: 45,
        batchablePct: 0,
      },
    ],
  },
  {
    id: "agent",
    label: "Coding agent",
    blurb: "15k agent runs that must not get dumber",
    lines: [
      {
        id: "preset-agent",
        label: "Repo agent",
        provider: "anthropic",
        modelId: "claude-fable-5.2",
        requestsPerMonth: 15_000,
        inputTokens: 9_000,
        outputTokens: 1_200,
        task: "agentic",
        quality: "frontier",
        cacheablePrefixPct: 55,
        batchablePct: 10,
      },
    ],
  },
];

export const AI_EXAMPLES = [
  "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.",
  "Our RAG app answers 60k questions a month on Gemini, each with 8 retrieved chunks of about 500 tokens, plus a 1,500 token system prompt.",
  "A code review agent on Claude Opus, 8k runs a month, big diffs, quality really matters.",
];
