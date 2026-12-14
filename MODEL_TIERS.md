# Model tiers

The cost engine only needs one thing from a model to recommend it: does it clear
the user's quality bar *for this task*? Answering that with a single "good / bad"
label is how cost calculators end up recommending a model that cannot follow
instructions. So every model carries six tiers, one per task type, on a 1–4
scale.

## The scale

| Tier | Label | Means |
| --- | --- | --- |
| 4 | Frontier | Best public quality for this task. If quality is the product, this is the safe default. |
| 3 | Strong | Handles production work in this task with normal review. Not a compromise for most teams. |
| 2 | Mid | Fine for high-volume, low-stakes work. Will need spot checks and a fallback for hard cases. |
| 1 | Budget | Only for mechanical work. Expect visible failures on anything ambiguous. |

The user's bar maps to the floor the model must reach:

| Bar in the form | Required tier |
| --- | --- |
| "Must stay frontier" | 4 |
| "Good enough is fine" | 3 |
| "Cheapest that works" | 2 |

A model with tier 3 can satisfy a tier-3 bar. The engine then picks the
**cheapest** model that clears the floor — not merely a cheaper one — and states
the margin in the report ("sits in the 3/4 tier … enough for your bar").

## Where the numbers come from

Three inputs, in order:

1. **Vendor documentation.** Context, modality, tool-calling and structured
   output support come from the provider's own model page. A model that cannot
   do tool calls is not a tier-3 agentic model, whatever a leaderboard says.
2. **Public leaderboards** (LMArena for chat preference, SWE-bench-style coding
   suites, IFEval for instruction following, and retrieval benchmarks for RAG).
   These are used to *order* models, not to produce a score.
3. **Generation and price sanity.** A model two releases behind its provider's
   flagship does not get tier 4 in the task that flagship is sold on. A model
   priced 50× lower than a frontier model is not assumed to be its equal.

The tiers are relative to the market on **2026-12-12**, the same date as the
prices. They will age.

## The catalog

Task columns are chat, classification/extraction, summarisation, code, RAG,
agentic. `4/3/3/3/3/3` means tier 4 for chat and tier 3 for the rest.

| Provider | Lineup tier | Model | Chat | Class. | Summ. | Code | RAG | Agentic | Context |
| --- | --- | --- | :-: | :-: | :-: | :-: | :-: | :-: | ---: |
| OpenAI | flagship | GPT-6.3 Astra | 4 | 4 | 4 | 4 | 4 | 4 | 400K |
| OpenAI | mid | GPT-6.2 Sol | 3 | 4 | 3 | 3 | 3 | 3 | 400K |
| OpenAI | mid | GPT-6.1 Terra | 3 | 4 | 3 | 2 | 3 | 2 | 400K |
| OpenAI | small | GPT-6 Luna | 2 | 3 | 2 | 1 | 2 | 1 | 400K |
| Anthropic | flagship | Claude Fable 5.2 | 4 | 4 | 4 | 4 | 4 | 4 | 1M |
| Anthropic | flagship | Claude Opus 5.5 | 4 | 4 | 4 | 4 | 4 | 4 | 1M |
| Anthropic | mid | Claude Sonnet 5.5 | 3 | 4 | 4 | 3 | 3 | 3 | 1M |
| Anthropic | small | Claude Haiku 5.5 | 2 | 3 | 3 | 2 | 2 | 1 | 1M |
| Google | flagship | Gemini 4 Carbon | 4 | 4 | 4 | 4 | 4 | 4 | 1M |
| Google | flagship | Gemini 4 Neon | 4 | 4 | 4 | 4 | 4 | 3 | 1M |
| Google | mid | Gemini 3.8 Flash | 3 | 4 | 4 | 3 | 3 | 2 | 1M |
| Google | small | Gemini 3.5 Flash-Lite | 2 | 3 | 3 | 1 | 2 | 1 | 1M |
| Mistral | flagship | Mistral Large 4 | 3 | 4 | 4 | 4 | 3 | 3 | 1M |
| Mistral | mid | Mistral Small 4 | 3 | 4 | 3 | 3 | 3 | 2 | 256K |
| Mistral | small | Ministral 3 8B | 2 | 3 | 2 | 1 | 2 | 1 | 256K |
| DeepSeek | flagship | DeepSeek V4 Pro | 4 | 4 | 4 | 4 | 4 | 4 | 1M |
| DeepSeek | mid | DeepSeek V4.1 Flash | 3 | 4 | 4 | 3 | 3 | 3 | 1M |
| Together | flagship | Qwen4 Max | 4 | 4 | 4 | 4 | 4 | 4 | 256K |
| Together | flagship | Muse Spark Open 816B | 3 | 4 | 4 | 4 | 4 | 3 | 256K |
| Together | mid | GLM-5.3 | 3 | 4 | 4 | 3 | 3 | 3 | 1M |
| Together | small | Qwen3.8 Flash | 2 | 3 | 3 | 2 | 2 | 1 | 256K |
| Groq | flagship | Qwen3.8 27B | 3 | 3 | 3 | 3 | 3 | 3 | 131K |
| Groq | mid | GPT-OSS 120B | 3 | 3 | 3 | 3 | 3 | 2 | 131K |
| Groq | small | GPT-OSS 20B | 2 | 3 | 2 | 2 | 2 | 1 | 131K |

## Why some rows look odd

**Classification is generous to small models.** Tagging a ticket, extracting a
JSON field or answering a yes/no question is a different skill from holding a
conversation. A 20B model with a good prompt is tier 3 at classification while
being tier 2 at chat. Every small model in the catalog gets that treatment, and
the tests assert that no provider is missing its classification tier.

**Flagship lineups are not all tier 4.** Qwen3.8 27B is Groq's highest-priced
public model, so its *lineup* tier is "flagship", but it is a 27B open-weight
model and it is tier 3 across the board. Lineup tier is a shopping aid; quality
tier is what the engine uses. Conflating the two would make the engine route
work to a model it has never justified.

**Muse Spark Open 816B is tier 3 at chat but tier 4 at code and RAG.** That is
the point of per-task tiers. It is the row most likely to be wrong, because
open-weight benchmarks and real-world chat quality diverge; it is included
because Together lists it and teams do run it.

**Two flagships per provider cost nothing.** Anthropic, Google and Together
publish two top models each. Keeping both means a user can enter the exact
model they run rather than the nearest one, which makes the baseline honest.
The engine still recommends only the cheapest model that clears the bar.

**DeepSeek and Groq.** DeepSeek publishes exactly two models, so it has no
"smallest" row; Groq was added as the seventh provider so that six providers
still offer a complete flagship / mid / smallest ladder. This is a deliberate
choice to keep every price real rather than filling DeepSeek's empty slot with
an invented model. `PRICING_SOURCES.md` records the same reasoning.

## Sources for each placement

Each tier is the vendor's own model card (context, modality, tool calling,
structured output) plus the benchmark family for that task. The per-model vendor
URL is in `PRICING_SOURCES.md`; the ordering evidence is:

| Task | Source read | What it was used for |
| --- | --- | --- |
| Chat | LMArena (lmarena.ai) pairwise leaderboard | Preference ordering between releases, not a score |
| Classification / extraction | IFEval (instruction following) + vendor JSON-mode docs | Whether a small model can follow a closed schema |
| Summarisation | LMArena long-context subset + vendor context limits | Quality at 10k–100k token inputs |
| Code | SWE-bench Verified and LiveCodeBench public results | Whether a model ships working code, not snippets |
| RAG | BEIR retrieval benchmarks + vendor context and citation docs | Answering from retrieved text without inventing |
| Agentic | τ-bench (tool-use) + vendor function-calling docs | Multi-step reliability, where errors compound |

Where the evidence is thin, the placement is a judgment and is flagged here:

- **Muse Spark Open 816B** — open weights, thin independent chat evidence. Tier 3
  at chat, tier 4 at code/RAG based on its benchmark profile. The row most likely
  to be wrong.
- **Groq Qwen3.8 27B** — no independent benchmark at this size and date. Tier 3
  across the board from the Qwen family's published evaluations, discounted one
  step for size.
- **Ministral 3 8B code** — tier 1 is a judgement from its price and size, not a
  failed benchmark. No public code eval was available.
- **GLM-5.3 agentic** — tier 3 assumes reliable tool calling from the vendor docs;
  I did not run a multi-step test.

## Routing splits

Routing assumes that a share of traffic in a task is easy enough for a model one
tier below the bar, and the rest is not. The share is a judgement about how much
difficulty varies *within* a task:

| Task | Routed share | Why |
| --- | --- | --- |
| Classification | 70% | Most tickets are short and unambiguous. The tail is not. |
| Summarisation | 45% | Short, well-structured documents are easy; long messy ones are not. |
| RAG | 35% | A clean retrieved answer is easy; multi-hop questions are not. |
| Chat | 30% | FAQs and small talk dominate volume; escalations do not. |
| Code | 20% | Boilerplate is easy; anything touching real logic is not. |
| Agentic | 10% | Errors compound across steps, so almost nothing is safely downgraded. |

Routing is applied **after** the downgrade and measured on the downgraded
model's price, so it cannot re-claim the downgrade's saving. The routed target
must also be strictly cheaper, which is why a chat line already sitting on the
cheapest tier-3 model shows $0 for routing rather than a made-up number.

These percentages are assumptions, not measurements. They are printed on every
report and in the methodology page, and they are the first number to test if you
disagree with a result.

## Known weaknesses

- **It is not an eval.** A tier is a prior, not a measurement of *your* data.
  A model that is tier 3 overall can be tier 1 on your domain (legal clauses,
  dialect, proprietary schema).
- **Coarse on purpose.** Four buckets cannot express "slightly worse at long
  context but better at JSON". The engine compensates by letting the user set
  the bar conservatively and by printing the exact model it chose.
- **The 50× gap is real.** A tier-3 model can be 50× cheaper per token than a
  tier-4 model. A large saving is arithmetically correct and still wrong if your
  bar is optimistic. The report says this in the hero when savings exceed 85%.
- **Stale by design.** Tiers are pinned to the pricing date. A better release
  does not move them automatically.

What I would do next: run 200 real requests per customer through their current
model and the recommended one, grade both with a task-specific rubric, and store
the pass rate next to the price. That turns a tier into a measurement — and it
is the only way to responsibly recommend a 50× downgrade.
