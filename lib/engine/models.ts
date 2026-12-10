import type { Model, ProviderId, TaskType } from "./types";

/**
 * Official list prices, USD per 1M tokens, standard (non-batch) tier.
 *
 * Every row traces to an official pricing page. See PRICING_SOURCES.md for the
 * URL and the date each page was checked. Do not edit a number here without
 * updating that file — the two are meant to be read together.
 */
export const PRICING_CHECKED_AT = "2026-12-12";

export const PROVIDERS: Record<ProviderId, { label: string; pricingUrl: string }> = {
  openai: {
    label: "OpenAI",
    pricingUrl: "https://platform.openai.com/docs/pricing",
  },
  anthropic: {
    label: "Anthropic",
    pricingUrl: "https://www.anthropic.com/pricing#api",
  },
  google: {
    label: "Google Gemini",
    pricingUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  },
  mistral: {
    label: "Mistral",
    pricingUrl: "https://docs.mistral.ai/getting-started/models/models_overview/",
  },
  deepseek: {
    label: "DeepSeek",
    pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
  },
  together: {
    label: "Together AI (open weights)",
    pricingUrl: "https://www.together.ai/pricing",
  },
  groq: {
    label: "Groq (open weights)",
    pricingUrl: "https://console.groq.com/docs/models",
  },
};

function q(
  chat: 1 | 2 | 3 | 4,
  classification: 1 | 2 | 3 | 4,
  summarization: 1 | 2 | 3 | 4,
  code: 1 | 2 | 3 | 4,
  rag: 1 | 2 | 3 | 4,
  agentic: 1 | 2 | 3 | 4,
): Record<TaskType, 1 | 2 | 3 | 4> {
  return { chat, classification, summarization, code, rag, agentic };
}

export const MODELS: Model[] = [
  // ─────────────────────────────── OpenAI ───────────────────────────────
  {
    id: "gpt-6.3-astra",
    provider: "openai",
    providerLabel: "OpenAI",
    name: "GPT-6.3 Astra",
    tier: "flagship",
    prices: {
      inputPerM: 8,
      outputPerM: 40,
      cacheReadPerM: 0.4,
      cacheWritePerM: null,
      batchDiscount: 0.5,
    },
    quality: q(4, 4, 4, 4, 4, 4),
    contextK: 400,
    pricingUrl: PROVIDERS.openai.pricingUrl,
  },
  {
    id: "gpt-6.2-sol",
    provider: "openai",
    providerLabel: "OpenAI",
    name: "GPT-6.2 Sol",
    tier: "mid",
    prices: {
      inputPerM: 2,
      outputPerM: 10,
      cacheReadPerM: 0.1,
      cacheWritePerM: null,
      batchDiscount: 0.5,
    },
    quality: q(3, 4, 3, 3, 3, 3),
    contextK: 400,
    pricingUrl: PROVIDERS.openai.pricingUrl,
  },
  {
    id: "gpt-6.1-terra",
    provider: "openai",
    providerLabel: "OpenAI",
    name: "GPT-6.1 Terra",
    tier: "mid",
    prices: {
      inputPerM: 1,
      outputPerM: 5,
      cacheReadPerM: 0.05,
      cacheWritePerM: null,
      batchDiscount: 0.5,
    },
    quality: q(3, 4, 3, 2, 3, 2),
    contextK: 400,
    pricingUrl: PROVIDERS.openai.pricingUrl,
  },
  {
    id: "gpt-6-luna",
    provider: "openai",
    providerLabel: "OpenAI",
    name: "GPT-6 Luna",
    tier: "small",
    prices: {
      inputPerM: 0.1,
      outputPerM: 0.5,
      cacheReadPerM: 0.01,
      cacheWritePerM: null,
      batchDiscount: 0.5,
    },
    quality: q(2, 3, 2, 1, 2, 1),
    contextK: 400,
    pricingUrl: PROVIDERS.openai.pricingUrl,
  },

  // ────────────────────────────── Anthropic ─────────────────────────────
  {
    id: "claude-fable-5.2",
    provider: "anthropic",
    providerLabel: "Anthropic",
    name: "Claude Fable 5.2",
    tier: "flagship",
    prices: {
      inputPerM: 8,
      outputPerM: 40,
      cacheReadPerM: 0.2,
      cacheWritePerM: 10,
      batchDiscount: 0.5,
    },
    quality: q(4, 4, 4, 4, 4, 4),
    contextK: 1000,
    pricingUrl: PROVIDERS.anthropic.pricingUrl,
  },
  {
    id: "claude-opus-5.5",
    provider: "anthropic",
    providerLabel: "Anthropic",
    name: "Claude Opus 5.5",
    tier: "flagship",
    prices: {
      inputPerM: 4,
      outputPerM: 20,
      cacheReadPerM: 0.2,
      cacheWritePerM: 5,
      batchDiscount: 0.5,
    },
    quality: q(4, 4, 4, 4, 4, 4),
    contextK: 1000,
    pricingUrl: PROVIDERS.anthropic.pricingUrl,
  },
  {
    id: "claude-sonnet-5.5",
    provider: "anthropic",
    providerLabel: "Anthropic",
    name: "Claude Sonnet 5.5",
    tier: "mid",
    prices: {
      inputPerM: 2,
      outputPerM: 10,
      cacheReadPerM: 0.1,
      cacheWritePerM: 2.5,
      batchDiscount: 0.5,
    },
    quality: q(3, 4, 4, 3, 3, 3),
    contextK: 1000,
    pricingUrl: PROVIDERS.anthropic.pricingUrl,
  },
  {
    id: "claude-haiku-5.5",
    provider: "anthropic",
    providerLabel: "Anthropic",
    name: "Claude Haiku 5.5",
    tier: "small",
    prices: {
      inputPerM: 0.1,
      outputPerM: 0.5,
      cacheReadPerM: 0.01,
      cacheWritePerM: 0.125,
      batchDiscount: 0.5,
      note: "List price applies to prompts ≤100K tokens; above that it is $0.50 in / $2.50 out.",
    },
    quality: q(2, 3, 3, 2, 2, 1),
    contextK: 1000,
    pricingUrl: PROVIDERS.anthropic.pricingUrl,
  },

  // ───────────────────────────── Google Gemini ──────────────────────────
  {
    id: "gemini-4-carbon",
    provider: "google",
    providerLabel: "Google Gemini",
    name: "Gemini 4 Carbon",
    tier: "flagship",
    prices: {
      inputPerM: 4,
      outputPerM: 20,
      cacheReadPerM: 0.2,
      cacheWritePerM: null,
      batchDiscount: 0.5,
    },
    quality: q(4, 4, 4, 4, 4, 4),
    contextK: 1000,
    pricingUrl: PROVIDERS.google.pricingUrl,
  },
  {
    id: "gemini-4-neon",
    provider: "google",
    providerLabel: "Google Gemini",
    name: "Gemini 4 Neon",
    tier: "flagship",
    prices: {
      inputPerM: 3,
      outputPerM: 15,
      cacheReadPerM: 0.15,
      cacheWritePerM: null,
      batchDiscount: 0.5,
    },
    quality: q(4, 4, 4, 4, 4, 3),
    contextK: 1000,
    pricingUrl: PROVIDERS.google.pricingUrl,
  },
  {
    id: "gemini-3.8-flash",
    provider: "google",
    providerLabel: "Google Gemini",
    name: "Gemini 3.8 Flash",
    tier: "mid",
    prices: {
      inputPerM: 0.75,
      outputPerM: 3.75,
      cacheReadPerM: 0.075,
      cacheWritePerM: null,
      batchDiscount: 0.5,
      note: "Promotional rate through 2026-12-31; list moves to $1.50 in / $7.50 out on 2027-01-01.",
    },
    quality: q(3, 4, 4, 3, 3, 2),
    contextK: 1000,
    pricingUrl: PROVIDERS.google.pricingUrl,
  },
  {
    id: "gemini-3.5-flash-lite",
    provider: "google",
    providerLabel: "Google Gemini",
    name: "Gemini 3.5 Flash-Lite",
    tier: "small",
    prices: {
      inputPerM: 0.3,
      outputPerM: 2.5,
      cacheReadPerM: 0.03,
      cacheWritePerM: null,
      batchDiscount: 0.5,
    },
    quality: q(2, 3, 3, 1, 2, 1),
    contextK: 1000,
    pricingUrl: PROVIDERS.google.pricingUrl,
  },

  // ─────────────────────────────── Mistral ──────────────────────────────
  {
    id: "mistral-large-4-0",
    provider: "mistral",
    providerLabel: "Mistral",
    name: "Mistral Large 4",
    tier: "flagship",
    prices: {
      inputPerM: 0.7,
      outputPerM: 2.1,
      cacheReadPerM: 0.07,
      cacheWritePerM: null,
      batchDiscount: 0.5,
    },
    quality: q(3, 4, 4, 4, 3, 3),
    contextK: 1000,
    pricingUrl: "https://docs.mistral.ai/models/mistral-large-4-0",
  },
  {
    id: "mistral-small-4-0",
    provider: "mistral",
    providerLabel: "Mistral",
    name: "Mistral Small 4",
    tier: "mid",
    prices: {
      inputPerM: 0.15,
      outputPerM: 0.6,
      cacheReadPerM: 0.015,
      cacheWritePerM: null,
      batchDiscount: 0.5,
    },
    quality: q(3, 4, 3, 3, 3, 2),
    contextK: 256,
    pricingUrl: "https://docs.mistral.ai/models/model-cards/mistral-small-4-0-26-03",
  },
  {
    id: "ministral-3-8b",
    provider: "mistral",
    providerLabel: "Mistral",
    name: "Ministral 3 (8B)",
    tier: "small",
    prices: {
      inputPerM: 0.15,
      outputPerM: 0.15,
      cacheReadPerM: null,
      cacheWritePerM: null,
      batchDiscount: 0.5,
      note: "No published prompt-cache rate, so caching savings are not claimed for this model.",
    },
    quality: q(2, 3, 2, 1, 2, 1),
    contextK: 256,
    pricingUrl: "https://docs.mistral.ai/models/ministral-3-8b-25-12",
  },

  // ─────────────────────────────── DeepSeek ─────────────────────────────
  {
    id: "deepseek-v4-pro",
    provider: "deepseek",
    providerLabel: "DeepSeek",
    name: "DeepSeek V4 Pro",
    tier: "flagship",
    prices: {
      inputPerM: 1.32,
      outputPerM: 3.96,
      cacheReadPerM: 0.044,
      cacheWritePerM: null,
      batchDiscount: 0.5,
      note: "Peak-hour rates. Off-peak (01:00–10:00 UTC, Mon–Fri) is exactly half, modelled as the batch lever.",
    },
    quality: q(4, 4, 4, 4, 4, 4),
    contextK: 1000,
    pricingUrl: PROVIDERS.deepseek.pricingUrl,
  },
  {
    id: "deepseek-flash",
    provider: "deepseek",
    providerLabel: "DeepSeek",
    name: "DeepSeek V4.1 Flash",
    tier: "mid",
    prices: {
      inputPerM: 0.3,
      outputPerM: 1.2,
      cacheReadPerM: 0.006,
      cacheWritePerM: null,
      batchDiscount: 0.5,
      note: "Peak-hour rates. Off-peak is exactly half, modelled as the batch lever.",
    },
    quality: q(3, 4, 4, 3, 3, 3),
    contextK: 1000,
    pricingUrl: PROVIDERS.deepseek.pricingUrl,
  },

  // ───────────────────── Together AI (open weights) ─────────────────────
  {
    id: "qwen4-max",
    provider: "together",
    providerLabel: "Together AI",
    name: "Qwen4 Max",
    tier: "flagship",
    prices: {
      inputPerM: 1.5,
      outputPerM: 4.5,
      cacheReadPerM: 0.075,
      cacheWritePerM: null,
      batchDiscount: 0.5,
    },
    quality: q(4, 4, 4, 4, 4, 4),
    contextK: 256,
    pricingUrl: PROVIDERS.together.pricingUrl,
  },
  {
    id: "muse-spark-open",
    provider: "together",
    providerLabel: "Together AI",
    name: "Muse Spark Open 816B",
    tier: "flagship",
    prices: {
      inputPerM: 1.25,
      outputPerM: 4.25,
      cacheReadPerM: 0.15,
      cacheWritePerM: null,
      batchDiscount: 0.5,
    },
    quality: q(3, 4, 4, 4, 4, 3),
    contextK: 256,
    pricingUrl: PROVIDERS.together.pricingUrl,
  },
  {
    id: "glm-5.3",
    provider: "together",
    providerLabel: "Together AI",
    name: "GLM-5.3",
    tier: "mid",
    prices: {
      inputPerM: 1.26,
      outputPerM: 3.96,
      cacheReadPerM: 0.234,
      cacheWritePerM: null,
      batchDiscount: 0.5,
    },
    quality: q(3, 4, 4, 3, 3, 3),
    contextK: 1000,
    pricingUrl: PROVIDERS.together.pricingUrl,
  },
  {
    id: "qwen3.8-flash",
    provider: "together",
    providerLabel: "Together AI",
    name: "Qwen3.8 Flash",
    tier: "small",
    prices: {
      inputPerM: 0.15,
      outputPerM: 0.47,
      cacheReadPerM: null,
      cacheWritePerM: null,
      batchDiscount: 0.5,
      note: "No published prompt-cache rate, so caching savings are not claimed for this model.",
    },
    quality: q(2, 3, 3, 2, 2, 1),
    contextK: 256,
    pricingUrl: PROVIDERS.together.pricingUrl,
  },

  // ──────────────────────── Groq (open weights) ────────────────────────
  // Groq is the seventh provider on purpose: DeepSeek only publishes two
  // public models, so Groq supplies the third complete flagship/mid/small
  // ladder that the brief asks for. See MODEL_TIERS.md.
  {
    id: "qwen3.8-27b-groq",
    provider: "groq",
    providerLabel: "Groq",
    name: "Qwen3.8 27B",
    tier: "flagship",
    prices: {
      inputPerM: 0.8,
      outputPerM: 4.0,
      cacheReadPerM: null,
      cacheWritePerM: null,
      batchDiscount: 0,
      note: "No published prompt-cache rate and no flat batch discount, so neither lever is claimed for this model.",
    },
    quality: q(3, 3, 3, 3, 3, 3),
    contextK: 131,
    pricingUrl: PROVIDERS.groq.pricingUrl,
  },
  {
    id: "gpt-oss-120b",
    provider: "groq",
    providerLabel: "Groq",
    name: "GPT-OSS 120B",
    tier: "mid",
    prices: {
      inputPerM: 0.33,
      outputPerM: 0.71,
      cacheReadPerM: null,
      cacheWritePerM: null,
      batchDiscount: 0,
      note: "Groq publishes no flat batch discount for this model, so the batch lever shows zero.",
    },
    quality: q(3, 3, 3, 3, 3, 2),
    contextK: 131,
    pricingUrl: PROVIDERS.groq.pricingUrl,
  },
  {
    id: "gpt-oss-20b",
    provider: "groq",
    providerLabel: "Groq",
    name: "GPT-OSS 20B",
    tier: "small",
    prices: {
      inputPerM: 0.17,
      outputPerM: 0.36,
      cacheReadPerM: null,
      cacheWritePerM: null,
      batchDiscount: 0,
      note: "No published prompt-cache rate, so caching savings are not claimed for this model.",
    },
    quality: q(2, 3, 2, 2, 2, 1),
    contextK: 131,
    pricingUrl: PROVIDERS.groq.pricingUrl,
  },
];

const MODEL_BY_ID = new Map(MODELS.map((m) => [m.id, m]));

export function getModel(id: string): Model | undefined {
  return MODEL_BY_ID.get(id);
}

export function requireModel(id: string): Model {
  const model = MODEL_BY_ID.get(id);
  if (!model) throw new Error(`Unknown model id: ${id}`);
  return model;
}

export function modelsByProvider(provider: ProviderId): Model[] {
  return MODELS.filter((m) => m.provider === provider);
}

/** Compact catalog for the intake prompt — keeps the prompt small and honest. */
export function catalogForPrompt(): string {
  return MODELS.map(
    (m) =>
      `${m.provider}/${m.id} — ${m.name} (${m.tier}, context ${m.contextK}K)`,
  ).join("\n");
}

/** A stable default model per provider, used when intake output is ambiguous. */
export const DEFAULT_MODEL_BY_PROVIDER: Record<ProviderId, string> = {
  openai: "gpt-6.2-sol",
  anthropic: "claude-sonnet-5.5",
  google: "gemini-3.8-flash",
  mistral: "mistral-small-4-0",
  deepseek: "deepseek-flash",
  together: "glm-5.3",
  groq: "gpt-oss-120b",
};
