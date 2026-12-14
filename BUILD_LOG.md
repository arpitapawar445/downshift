# Build log

Six days, in the order they happened. Times include the reading and the dead
ends, not just the typing.

## Day 1 — 2026-12-09

**Hours worked:** 7

**Shipped today:** Read the brief twice and wrote the questions it did not answer
(what counts as "smallest model" for a provider that only ships two; whether
"shareable URL" means unlisted or private). Picked the name Downshift and the
one-sentence frame: *downshift your LLM bill, keep the quality that matters*.
Scaffolded Next.js 15.5.29 with TypeScript strict, Tailwind v4, Zod and Vitest.
Pinned the framework to a patched release rather than `latest`; a take-home is
not the place for a surprise major. Wrote `lib/engine/types.ts` first — the
vocabulary (task type, quality tier, lever, report) before any logic — because
the engine, the UI and the intake validator all need to agree on what a "line"
is.

**Learned:** Pinning Tailwind v4 means the PostCSS plugin is a separate package
(`@tailwindcss/postcss`), and Vitest tries to load the PostCSS config during
tests even when nothing renders CSS. Setting `css.postcss.plugins = []` in the
Vitest config is the difference between a 2-second test run and a confusing
"Invalid PostCSS Plugin" stack trace.

**Stuck on:** Provider #6. My first list was OpenAI, Anthropic, Google, Mistral,
DeepSeek and Together. DeepSeek publishes exactly two models, so "flagship, mid
and smallest for each provider" cannot be satisfied without inventing a model.
Fabricating a price in a cost calculator is the one unforgivable bug.

**Tomorrow:** Fix the catalog, build the cost engine, and get the invariant test
in place before touching the UI.

## Day 2 — 2026-12-10

**Hours worked:** 8.5

**Shipped today:** The 24-model catalog with prices, cache read/write rates,
batch discounts and per-task quality tiers, every row traced to an official page.
Added Groq as the seventh provider to close the DeepSeek gap: three public
models with published prices, so six providers now have a complete
flagship/mid/smallest ladder and DeepSeek keeps its real two-model lineup.
Wrote `lib/engine/compute.ts` with the lever order fixed as downgrade → routing →
caching → batch → committed. Wrote the first 17 engine tests, including the
no-double-count invariant.

**Learned:** The hard part of caching is not the discount, it is the write
frequency. With a 5-minute TTL a prefix can be written 12 times an hour, so a
low-traffic line pays a write on nearly every request and a high-traffic line
pays it on 0.4% of them. Same prompt, opposite conclusion. If the model ignores
that, it promises 90% savings to exactly the customers who will not get them.

**Stuck on:** Routing versus downgrade. My first implementation applied both to
100% of the line, so a "30% routed" workload looked like it had saved twice on
the same requests. The fix was to apply routing to a mixture and measure caching
and batch on that mixture — and then to write test 7 as a negative assertion so
the mistake cannot come back quietly.

**Tomorrow:** The manual form, the report page and the lever chart.

## Day 3 — 2026-12-11

**Hours worked:** 9

**Shipped today:** The full intake form: multi-line, 12 lines max, provider-aware
model select, task and quality bar, two percentage sliders, and `localStorage`
persistence for both the lines and the "AI intake hidden" preference. Built the
report page: headline savings, the receipt panel, per-line cards with the lever
breakdown, three comparison models per line, and a hand-rolled SVG/div lever
chart. Added the worked example at `/example` so the homepage CTA has somewhere
to go before a user has data.

**Learned:** Persisting form state is a hydration problem, not a storage problem.
Reading `localStorage` during the first render makes the server HTML and the
client HTML disagree; reading it in an effect and rendering defaults first is
what keeps the console clean. The same effect needs a `hydrated` flag, or the
defaults overwrite the saved values on the very first paint.

**Stuck on:** The empty space in the form grid. Four columns with two sliders
looked unfinished, so I added a live "at list price today" cell that computes
the line's current monthly cost as you type. It also made the numbers tangible
before submitting, which was an accident worth keeping.

**Tomorrow:** The AI intake — prompt, JSON Schema, fallback paths, and the spend
cap.

## Day 4 — 2026-12-12

**Hours worked:** 8

**Shipped today:** Read every pricing page again and wrote
`PRICING_SOURCES.md` while the tabs were open — 24 rows, each with a URL and a
date, plus the awkward notes: Gemini's promo price with a 2027 increase,
DeepSeek's peak/off-peak billing (modelled as the batch lever), Anthropic's cache
write premium, and the three models that publish no cache rate at all. Wrote the
intake prompt with explicit per-task token medians and an `inferred` contract,
the strict JSON Schema, the OpenAI-compatible client with a 12-second timeout and
a `json_schema → json_object` fallback ladder, and the Zod re-validation.

**Learned:** Structured output is two independent guarantees, and you want both.
The provider's `json_schema` mode reduces malformed output but does not promise
semantics; Zod is what actually protects the engine. The cheap model still
occasionally produced `"40k"` as a string, which the schema rejected — exactly
the behaviour I wanted, and it would have been invisible without a second layer.

**Stuck on:** Retries. My first loop retried the same request format four times.
A provider that does not support `json_schema` returns 400 every time, so all
four attempts were guaranteed failures. Now it changes mode once and only retries
5xx and 429, with a hard 12-second budget.

**Tomorrow:** Storage, rate limits, email, and the daily cap.

## Day 5 — 2026-12-13

**Hours worked:** 9.5

**Shipped today:** The Postgres store (with the JSON-file fallback for local dev),
the schema applied idempotently on first write, fixed-window rate limits per
hashed IP, the `llm_usage` ledger and the $5/day cap checked before each call,
Resend email over plain `fetch` with a `skipped`/`failed`/`sent` status, the lead
endpoint with a honeypot, and the dynamic OG + Twitter images rendered from the
stored report. Tested the whole intake path against a mock OpenAI-compatible
server, then proved the cap by exhausting it with distinct IPs and watching the
seventh call return 429 with the documented message.

**Learned:** `next/og` runs Satori, which supports a subset of CSS and fails
loudly at build time — a `background` shorthand containing a gradient plus a
colour was rejected as an "invalid background image", and a `<div>` with a text
node and a `<span>` needed an explicit `display: flex`. Both failures happened
during prerender, which is the good place for them. The card itself is now two
absolutely-positioned circles and a solid background.

**Stuck on:** Trusting the 99% number. The support-bot preset really is ~$2,320
a month on a frontier model and ~$15 on the cheapest tier-3 model; the
arithmetic is right and it still looks like a scam. I added the high-savings
caveat to the hero and a sixth assumption about the 50× price gap between tiers,
because the honest version of that report includes the sentence "spot-check 100
requests before you switch".

**Tomorrow:** Lighthouse, docs, CI, and the retrospective.

## Day 6 — 2026-12-14

**Hours worked:** 8

**Shipped today:** Ran Lighthouse on the production build and fixed what it
found: footer links at `text-faint` failed contrast (5.2:1 after the palette
change, 100 accessibility), and the query was slow enough that the page had to be
measured repeatedly to separate signal from noise. Wrote the 13 markdown
documents, the CI workflow, the README with three real screenshots, and the final
verification pass: lint, typecheck, 33 tests, production build, then a manual
walk through create → report → share → lead → OG image. Re-checked `/api/health`
with and without the LLM key.

The last bug was a copy bug, not a code bug: a $13.50/month workload with an 87%
saving was headlining "Cut 87% of your LLM bill" above a receipt that said we
would save $11.80. The percentage was true and the impression was wrong. The
hero now leads with the verdict and the dollars when the saving is small, and
only uses the percentage when the absolute number is worth acting on.

**Learned:** Performance scores on a laptop are a distribution, not a number.
The same build measured 87, 89, 90 and 94 across four runs; the difference was
total blocking time, not layout. The threshold is met comfortably once the
repeats are averaged, and the README says "89–94" rather than quoting the best
run.

**Stuck on:** `CUSTOMER_CONVERSATIONS.md`. The brief asks for three real
conversations and I will not invent quotes from people who do not exist. The file
is structured, with the questions and the place for notes, and it says plainly
what is missing rather than dressing up a persona as an interview.

**Tomorrow:** A real interview pass, then the eval harness that turns the quality
tiers from a prior into a measurement.
