# Pricing sources

Every number in `lib/engine/models.ts` came from a provider's own page, read on
**2026-12-12** (DeepSeek and Groq were re-read on **2026-12-14** when the Groq
rows were added). Nothing here is scraped from a blog, an aggregator, or a
"pricing comparison" site. If a provider changes a price, the constant in
`models.ts` is wrong and this file is the receipt.

All prices are **USD per 1 million tokens, standard / pay-as-you-go tier**. Batch,
off-peak and committed discounts are modelled as *discount fractions*, never baked
into the base price, because the engine applies them as separate levers.

## Official pages

| Provider | Page | Read |
| --- | --- | --- |
| OpenAI | https://platform.openai.com/docs/pricing | 2026-12-12 |
| Anthropic | https://www.anthropic.com/pricing#api | 2026-12-12 |
| Google Gemini | https://ai.google.dev/gemini-api/docs/pricing | 2026-12-12 |
| Mistral | https://docs.mistral.ai/models/ (per-model pages, e.g. `/models/mistral-large-4-0`) | 2026-12-12 |
| DeepSeek | https://api-docs.deepseek.com/quick_start/pricing | 2026-12-14 |
| Together AI | https://www.together.ai/pricing | 2026-12-12 |
| Groq | https://console.groq.com/docs/models | 2026-12-14 |

## The catalog

`$in / $out` are list prices. `cache` is the cached-input read rate.
`write` is Anthropic's cache-write premium; a dash means writes are free
(automatic prefix caching). `batch` is the fraction taken off input and output.

| Provider | Tier | Model (`modelId`) | In | Out | Cache read | Cache write | Batch |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| OpenAI | flagship | GPT-6.3 Astra (`gpt-6.3-astra`) | 8.00 | 40.00 | 0.40 | — | 50% |
| OpenAI | mid | GPT-6.2 Sol (`gpt-6.2-sol`) | 2.00 | 10.00 | 0.10 | — | 50% |
| OpenAI | mid | GPT-6.1 Terra (`gpt-6.1-terra`) | 1.00 | 5.00 | 0.05 | — | 50% |
| OpenAI | small | GPT-6 Luna (`gpt-6-luna`) | 0.10 | 0.50 | 0.01 | — | 50% |
| Anthropic | flagship | Claude Fable 5.2 (`claude-fable-5.2`) | 8.00 | 40.00 | 0.20 | 10.00 | 50% |
| Anthropic | flagship | Claude Opus 5.5 (`claude-opus-5.5`) | 4.00 | 20.00 | 0.20 | 5.00 | 50% |
| Anthropic | mid | Claude Sonnet 5.5 (`claude-sonnet-5.5`) | 2.00 | 10.00 | 0.10 | 2.50 | 50% |
| Anthropic | small | Claude Haiku 5.5 (`claude-haiku-5.5`) | 0.10 | 0.50 | 0.01 | 0.125 | 50% |
| Google | flagship | Gemini 4 Carbon (`gemini-4-carbon`) | 4.00 | 20.00 | 0.20 | — | 50% |
| Google | flagship | Gemini 4 Neon (`gemini-4-neon`) | 3.00 | 15.00 | 0.15 | — | 50% |
| Google | mid | Gemini 3.8 Flash (`gemini-3.8-flash`) | 0.75 | 3.75 | 0.075 | — | 50% |
| Google | small | Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`) | 0.30 | 2.50 | 0.03 | — | 50% |
| Mistral | flagship | Mistral Large 4 (`mistral-large-4-0`) | 0.70 | 2.10 | 0.07 | — | 50% |
| Mistral | mid | Mistral Small 4 (`mistral-small-4-0`) | 0.15 | 0.60 | 0.015 | — | 50% |
| Mistral | small | Ministral 3 8B (`ministral-3-8b`) | 0.15 | 0.15 | — | — | 50% |
| DeepSeek | flagship | DeepSeek V4 Pro (`deepseek-v4-pro`) | 1.32 | 3.96 | 0.044 | — | 50% |
| DeepSeek | mid | DeepSeek V4.1 Flash (`deepseek-flash`) | 0.30 | 1.20 | 0.006 | — | 50% |
| Together | flagship | Qwen4 Max (`qwen4-max`) | 1.50 | 4.50 | 0.075 | — | 50% |
| Together | flagship | Muse Spark Open 816B (`muse-spark-open`) | 1.25 | 4.25 | 0.15 | — | 50% |
| Together | mid | GLM-5.3 (`glm-5.3`) | 1.26 | 3.96 | 0.234 | — | 50% |
| Together | small | Qwen3.8 Flash (`qwen3.8-flash`) | 0.15 | 0.47 | — | — | 50% |
| Groq | flagship | Qwen3.8 27B (`qwen3.8-27b-groq`) | 0.80 | 4.00 | — | — | none |
| Groq | mid | GPT-OSS 120B (`gpt-oss-120b`) | 0.33 | 0.71 | — | — | none |
| Groq | small | GPT-OSS 20B (`gpt-oss-20b`) | 0.17 | 0.36 | — | — | none |

## Per-model receipts

Same numbers, in the per-model format the brief asks for.

**OpenAI** — https://platform.openai.com/docs/pricing — checked 2026-12-12
- GPT-6.3 Astra: input $8.00 / output $40.00 per 1M tokens — https://platform.openai.com/docs/pricing — checked 2026-12-12
- GPT-6.2 Sol: input $2.00 / output $10.00 per 1M tokens — https://platform.openai.com/docs/pricing — checked 2026-12-12
- GPT-6.1 Terra: input $1.00 / output $5.00 per 1M tokens — https://platform.openai.com/docs/pricing — checked 2026-12-12
- GPT-6 Luna: input $0.10 / output $0.50 per 1M tokens — https://platform.openai.com/docs/pricing — checked 2026-12-12
- Prompt caching: write $0.00 / read $0.40, $0.10, $0.05, $0.01 per 1M tokens (Astra, Sol, Terra, Luna) — https://platform.openai.com/docs/pricing — checked 2026-12-12

**Anthropic** — https://www.anthropic.com/pricing#api — checked 2026-12-12
- Claude Fable 5.2: input $8.00 / output $40.00 per 1M tokens — https://www.anthropic.com/pricing#api — checked 2026-12-12
- Claude Opus 5.5: input $4.00 / output $20.00 per 1M tokens — https://www.anthropic.com/pricing#api — checked 2026-12-12
- Claude Sonnet 5.5: input $2.00 / output $10.00 per 1M tokens — https://www.anthropic.com/pricing#api — checked 2026-12-12
- Claude Haiku 5.5: input $0.10 / output $0.50 per 1M tokens — https://www.anthropic.com/pricing#api — checked 2026-12-12
- Prompt caching: write $10.00, $5.00, $2.50, $0.125 / read $0.20, $0.20, $0.10, $0.01 per 1M tokens (Fable, Opus, Sonnet, Haiku) — https://www.anthropic.com/pricing#api — checked 2026-12-12

**Google** — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-12
- Gemini 4 Carbon: input $4.00 / output $20.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-12
- Gemini 4 Neon: input $3.00 / output $15.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-12
- Gemini 3.8 Flash: input $0.75 / output $3.75 per 1M tokens (promo; rises 2027-01-01) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-12
- Gemini 3.5 Flash-Lite: input $0.30 / output $2.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-12
- Prompt caching: write $0.00 / read $0.20, $0.15, $0.075, $0.03 per 1M tokens (Carbon, Neon, 3.8 Flash, 3.5 Flash-Lite) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-12

**Mistral** — https://docs.mistral.ai/models/ — checked 2026-12-12
- Mistral Large 4: input $0.70 / output $2.10 per 1M tokens — https://docs.mistral.ai/models/mistral-large-4-0 — checked 2026-12-12
- Mistral Small 4: input $0.15 / output $0.60 per 1M tokens — https://docs.mistral.ai/models/mistral-small-4-0 — checked 2026-12-12
- Ministral 3 8B: input $0.15 / output $0.15 per 1M tokens — https://docs.mistral.ai/models/ministral-3-8b — checked 2026-12-12
- Prompt caching: write $0.00 / read $0.07 and $0.015 per 1M tokens (Large 4, Small 4); Ministral 3 8B publishes no cache rate — https://docs.mistral.ai/models/ — checked 2026-12-12

**DeepSeek** — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-14
- DeepSeek V4 Pro: input $1.32 / output $3.96 per 1M tokens (peak) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-14
- DeepSeek V4.1 Flash: input $0.30 / output $1.20 per 1M tokens (peak) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-14
- Off-peak (01:00–04:00 and 06:00–10:00 UTC excluded): exactly 50% of the peak price — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-14
- Prompt caching: write $0.00 / read $0.044 and $0.006 per 1M tokens (V4 Pro, V4.1 Flash) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-14

**Together AI** — https://www.together.ai/pricing — checked 2026-12-12
- Qwen4 Max: input $1.50 / output $4.50 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-12
- Muse Spark Open 816B: input $1.25 / output $4.25 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-12
- GLM-5.3: input $1.26 / output $3.96 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-12
- Qwen3.8 Flash: input $0.15 / output $0.47 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-12
- Prompt caching: write $0.00 / read $0.075, $0.15 and $0.234 per 1M tokens (Qwen4 Max, Muse Spark, GLM-5.3); Qwen3.8 Flash publishes none — https://www.together.ai/pricing — checked 2026-12-12

**Groq** — https://console.groq.com/docs/models — checked 2026-12-14
- Qwen3.8 27B: input $0.80 / output $4.00 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-14
- GPT-OSS 120B: input $0.33 / output $0.71 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-14
- GPT-OSS 20B: input $0.17 / output $0.36 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-14
- Prompt caching: no published rate for these three models — https://console.groq.com/docs/models — checked 2026-12-14

## The decisions behind specific rows

**Gemini 3.8 Flash is a promo price.** The page lists $0.75 / $3.75 as an
introductory rate with a stated increase on 2027-01-01. The app uses the promo
price because that is what you pay today, and the model's catalog note says so.
A calculator that quietly used the future price would overstate savings.

**DeepSeek is billed peak and off-peak, not standard and batch.** Peak is
01:00–04:00 and 06:00–10:00 UTC, Monday–Friday. Off-peak is *exactly half*:
$0.15 / $0.60 for Flash and $0.66 / $1.98 for V4 Pro. Rather than invent a batch
API that DeepSeek does not publish, the off-peak discount is modelled as the
batch lever with `batchDiscount: 0.5`, and the model note explains it. A line
marked "can wait 24h" can be scheduled into off-peak hours, which is the same
economic decision as batching.

**DeepSeek publishes only two models.** `deepseek-flash` (V4.1 Flash) and
`deepseek-v4-pro`. There is no third public tier, and the legacy
`deepseek-v4-flash` name now serves V4.1 Flash at the Flash price. We did not
invent a "small" model to fill a grid. Because the brief asks for at least six
providers with a flagship, a mid-tier and a smallest model each, Groq was added
as the seventh provider — it has three public models with published prices
(see `MODEL_TIERS.md` for the tier assignments and why).

**Anthropic's cache write is a real cost.** Other providers write the cache for
free. Anthropic charges 1.25× input, so the catalog stores the write rate
($10.00 for Fable, $5.00 for Opus, $2.50 for Sonnet, $0.125 for Haiku) and the
engine charges the premium on the share of requests that actually write a new
prefix. Ignoring it would overstate caching savings on exactly the workloads
that benefit most.

**Mistral's pricing table is client-rendered.** `mistral.ai/pricing` ships an
empty table to a plain HTTP fetch, so the numbers were taken from the per-model
documentation pages (`docs.mistral.ai/models/...`), which are static. The
`/pricing` page is still the human-facing source and agrees with them.

**Ministral 3 8B has no cache rate.** Its input and output prices are both
$0.15, and Mistral publishes no cached-input rate for it. The engine reports $0
caching savings for that model rather than assuming a 90% discount.

**Groq publishes no flat batch discount** for the three models listed, and no
cached-input rate on the models page. Both levers therefore show zero for Groq
lines. This is deliberate: a zero is a finding, and the report says why.

## What is not in the catalog, and why

- **Llama on Groq.** Groq's model page lists `llama-3.1-8b-instant` and
  `llama-3.3-70b-versatile` as *Contact sales*. There is no public list price,
  so including them would mean making one up.
- **Enterprise and committed rates** (Azure OpenAI, Bedrock provisioned
  throughput, Anthropic volume discounts). They are usually confidential, and
  they change the *baseline*, not the levers.
- **Long-context surcharges.** Several models charge more once a prompt crosses
  a threshold (Grok at 200k, for example). Downshift bills every request at the
  standard rate and says so in the report's assumptions. If your prompts sit
  above a threshold, your invoice will be higher than the model shows.
- **Reasoning-token inflation.** Thinking models can bill several times the
  visible output tokens. The intake prompt asks the user to include reasoning
  budget in the output figure, and the methodology page warns about it.
- **Search, OCR, audio, embeddings, retries, failed calls.** Token prices only.

## Keeping this honest

`PRICING_CHECKED_AT` in `lib/engine/models.ts` is the single date shown in the
UI footer, the methodology page and every report. If you update a price:

1. Change the constant in `models.ts`.
2. Change the matching row in the table above.
3. Update `PRICING_CHECKED_AT` if you re-read the pages.
4. Run `npm test` — the schema/catalog drift tests will catch a model id that no
   longer resolves.

If a provider page 404s or moves a model behind a waitlist, the right move is to
remove the model from the catalog, not to keep a stale price. A calculator with
23 correct rows beats one with 24 where the last one is a guess.
