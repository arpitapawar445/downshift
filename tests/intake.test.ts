import { afterEach, describe, expect, it, vi } from "vitest";
import { catalogForPrompt, MODELS, PROVIDERS } from "@/lib/engine/models";
import { intakeLineSchema } from "@/lib/engine/schema";
import { estimateCostUsd, extractWorkload, llmConfigured } from "@/lib/intake/client";
import { INTAKE_JSON_SCHEMA } from "@/lib/intake/prompt";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("intake schema cannot drift from the catalog", () => {
  it("names every model id the prompt advertises", () => {
    const catalog = catalogForPrompt();
    for (const model of MODELS) {
      expect(catalog).toContain(`${model.provider}/${model.id}`);
    }
  });

  it("gives the model every provider the app can bill", () => {
    const enumValues = (INTAKE_JSON_SCHEMA.properties.lines.items.properties.provider as {
      enum: string[];
    }).enum;
    expect(new Set(enumValues)).toEqual(new Set(Object.keys(PROVIDERS)));
  });

  it("requires the same fields Zod validates", () => {
    const jsonRequired = new Set(
      (INTAKE_JSON_SCHEMA.properties.lines.items as { required: string[] }).required,
    );
    const zodKeys = new Set(Object.keys(intakeLineSchema.shape));
    expect(jsonRequired).toEqual(zodKeys);
  });

  it("caps line count where the prompt says eight", () => {
    const maxItems = (INTAKE_JSON_SCHEMA.properties.lines as { maxItems: number }).maxItems;
    expect(maxItems).toBe(8);
  });
});

describe("LLM failure paths are first-class", () => {
  it("reports not_configured without making a network call", async () => {
    vi.stubEnv("LLM_API_KEY", "");
    expect(llmConfigured()).toBe(false);
    const outcome = await extractWorkload(
      "A support bot doing forty thousand chats a month on a frontier model",
    );
    expect(outcome.ok).toBe(false);
    if (outcome.ok) return;
    expect(outcome.reason).toBe("not_configured");
    expect(outcome.message).toMatch(/manual form/i);
  });
});

describe("self-metering", () => {
  it("prices a call from token counts at the configured rate", () => {
    vi.stubEnv("LLM_INPUT_PRICE_PER_M", "0.10");
    vi.stubEnv("LLM_OUTPUT_PRICE_PER_M", "0.50");
    // 1,800 in × $0.10/1M + 420 out × $0.50/1M = $0.00018 + $0.00021
    expect(estimateCostUsd(1800, 420)).toBeCloseTo(0.00039, 9);
  });

  it("keeps a typical intake call far below the $5 daily cap", () => {
    vi.stubEnv("LLM_INPUT_PRICE_PER_M", "0.10");
    vi.stubEnv("LLM_OUTPUT_PRICE_PER_M", "0.50");
    const oneCall = estimateCostUsd(1800, 420);
    // Even 200 calls would cost four cents.
    expect(oneCall * 200).toBeLessThan(0.1);
    expect(oneCall * 10_000).toBeLessThan(5);
  });
});
